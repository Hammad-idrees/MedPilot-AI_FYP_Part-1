const logger = require("../utils/logger");

function getXrayBase() {
  const url = (process.env.XRAY_AI_URL || "").replace(/\/$/, "");
  if (!url) throw new Error("XRAY_AI_URL is not configured in the environment.");
  return url;
}

const NGROK_HEADER = { "ngrok-skip-browser-warning": "1" };

const health = async (_req, res, next) => {
  try {
    const base = getXrayBase();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    const upstream = await fetch(`${base}/health`, {
      headers: NGROK_HEADER,
      signal: controller.signal,
    }).finally(() => clearTimeout(timeout));

    if (!upstream.ok) {
      return res.status(502).json({ status: "offline", detail: `Upstream ${upstream.status}` });
    }

    const data = await upstream.json().catch(() => ({}));
    return res.json({ status: "online", ...data });
  } catch (err) {
    if (err.name === "AbortError") {
      return res.status(504).json({ status: "offline", detail: "Timeout" });
    }
    next(err);
  }
};

const analyze = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No image file provided. Send the file under the key 'file'." });
    }

    const base = getXrayBase();

    // Use Web API FormData + Blob so native fetch sets the correct
    // Content-Type boundary automatically (npm form-data is a Node stream
    // and is not compatible with native fetch body handling).
    const blob = new Blob([req.file.buffer], { type: req.file.mimetype });
    const form = new FormData();
    form.append("file", blob, req.file.originalname || "xray.jpg");

    logger.info("xray: forwarding to MedGemma", {
      filename: req.file.originalname,
      size: req.file.size,
      doctorId: req.user?.id,
    });

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 120_000); // 2 min for model inference

    let upstream;
    try {
      upstream = await fetch(`${base}/analyze`, {
        method: "POST",
        // Do NOT set Content-Type manually — fetch sets it with the correct boundary
        headers: NGROK_HEADER,
        body: form,
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeout);
    }

    const data = await upstream.json().catch(() => null);

    if (!upstream.ok) {
      logger.warn("xray: upstream error", { status: upstream.status, data });
      return res.status(502).json({
        message: data?.error || data?.message || data?.detail || `AI service returned ${upstream.status}`,
      });
    }

    // AI service returned 200 but reported an internal failure
    if (data?.success === false) {
      const errMsg = data?.error || data?.message || data?.detail || "AI service reported a failure.";
      logger.warn("xray: AI service failure", { error: errMsg });
      return res.status(502).json({ message: `AI service error: ${errMsg}` });
    }

    // Try common field names the AI service might use
    const findings =
      data?.findings ??
      data?.result ??
      data?.analysis ??
      data?.text ??
      data?.output ??
      data?.response ??
      (typeof data === "string" ? data : null);

    if (!findings) {
      logger.warn("xray: unexpected response shape", { data });
      return res.status(502).json({
        message: "Unexpected response from AI service. Check server logs for the actual shape.",
      });
    }

    logger.info("xray: analysis complete", { doctorId: req.user?.id });

    const response = { success: true, findings: String(findings) };

    // Forward optional enriched fields if the AI service includes them
    if (data?.heatmap)           response.heatmap           = data.heatmap;
    if (data?.pathology_scores)  response.pathology_scores  = data.pathology_scores;

    return res.json(response);
  } catch (err) {
    if (err.name === "AbortError") {
      return res.status(504).json({ message: "AI service timed out. The model may be loading — please retry." });
    }
    next(err);
  }
};

module.exports = { health, analyze };
