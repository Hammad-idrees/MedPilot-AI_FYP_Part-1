const HEALTH_TIMEOUT_MS = 5000;

// Reports whether the external AI engine answers /health. "ok" is what the
// frontend status badge treats as online; anything else renders as degraded/offline.
const health = async (_req, res) => {
  const baseUrl = (process.env.AI_ENGINE_URL || "").replace(/\/$/, "");
  if (!baseUrl) {
    return res.status(503).json({ status: "offline", detail: "AI_ENGINE_URL is not configured" });
  }

  try {
    const upstream = await fetch(`${baseUrl}/health`, {
      headers: { "ngrok-skip-browser-warning": "true" },
      signal: AbortSignal.timeout(HEALTH_TIMEOUT_MS),
    });
    if (!upstream.ok) {
      return res.status(502).json({ status: "degraded", detail: `Upstream responded ${upstream.status}` });
    }
    const body = await upstream.json().catch(() => ({}));
    return res.json({ ...body, status: "ok" });
  } catch (error) {
    const timedOut = error?.name === "TimeoutError" || error?.name === "AbortError";
    return res.status(503).json({ status: "offline", detail: timedOut ? "Timed out" : "Unreachable" });
  }
};

module.exports = { health };
