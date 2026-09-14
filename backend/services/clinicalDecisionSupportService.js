const prisma = require("../utils/prisma");
const logger = require("../utils/logger");
const { ValidationError } = require("../utils/errors");

function aiEngineFetchTimeoutMs() {
  const raw = process.env.AI_ENGINE_TIMEOUT_MS;
  const n = raw != null && raw !== "" ? Number(raw) : NaN;
  if (Number.isFinite(n) && n > 0) return n;
  // CPU LLM inference can take many minutes; avoid hanging forever without feedback.
  return 900_000;
}

function clampText(value, max = 320) {
  const str = String(value || "").trim();
  if (!str) return "";
  return str.length > max ? `${str.slice(0, max)}...` : str;
}

function toColabDiagnosisPayload(payload, attempt = 1) {
  const patient = payload?.patient || {};
  const clinical = payload?.clinicalInput || {};
  const symptoms = Array.isArray(clinical.symptoms) ? clinical.symptoms.filter(Boolean).join(", ") : "";
  const strictJsonHint =
    attempt > 1
      ? " Output strictly valid JSON only. No markdown, no prose, no trailing commas."
      : "";
  return {
    age: String(patient.age ?? ""),
    sex: String(patient.gender ?? ""),
    symptoms: clampText(symptoms, 260),
    vitals: clampText(clinical.vitals || "", 200),
    history: clampText([patient.chronicDiseases, patient.allergies].filter(Boolean).join("; "), 260),
    labs: clampText(`${clinical.additionalNotes || ""}${strictJsonHint}`, 320),
  };
}

function normalizeExternalDiagnosisResponse(json) {
  if (Array.isArray(json?.differentials)) return json;
  if (Array.isArray(json?.data?.differentials)) {
    return {
      differentials: json.data.differentials,
      explanation: json.data.explanation || json.data.notes || null,
    };
  }
  if (Array.isArray(json?.data?.differential_diagnoses)) {
    const d = json.data;
    const globalInvestigations = Array.isArray(d.recommended_investigations)
      ? d.recommended_investigations
      : [];
    return {
      differentials: d.differential_diagnoses.map((item, index) => ({
        rank: Number(item.rank) || index + 1,
        diagnosis: item.diagnosis || "Unknown diagnosis",
        confidence: Number(item.confidence) || 0,
        reasoning: item.reasoning ? String(item.reasoning) : null,
        evidenceFor: Array.isArray(item.supporting_features) && item.supporting_features.length
          ? item.supporting_features
          : [],
        evidenceAgainst: Array.isArray(item.against_features) && item.against_features.length
          ? item.against_features
          : [],
        recommendedNextTests:
          Array.isArray(item.recommended_tests) && item.recommended_tests.length
            ? item.recommended_tests
            : [],
        urgency: item.urgency || "routine",
      })),
      investigations: globalInvestigations,
      urgentFlags: Array.isArray(d.urgent_flags) ? d.urgent_flags : [],
      treatmentGuidance: d.treatment_guidance
        ? {
            firstLine: d.treatment_guidance.first_line || null,
            notes: d.treatment_guidance.notes || null,
          }
        : null,
      followUp: d.follow_up ? String(d.follow_up) : null,
      explanation: d.explanation || d.notes || null,
    };
  }
  throw new ValidationError("AI engine returned invalid differential response");
}

function shouldRetryColabResponse(status, bodyText) {
  if (status < 500) return false;
  const text = String(bodyText || "").toLowerCase();
  return (
    text.includes("expecting ',' delimiter") ||
    text.includes("no json in response") ||
    text.includes("jsondecodeerror")
  );
}

async function requestExternalAiEngine(payload) {
  const baseUrl = process.env.AI_ENGINE_URL;
  if (!baseUrl) {
    throw new ValidationError(
      "AI_ENGINE_URL is not configured. Configure backend to call ai-engine /predict service.",
    );
  }

  const normalizedBase = baseUrl.replace(/\/$/, "");
  const preferredPath = process.env.AI_ENGINE_DIAGNOSIS_PATH;
  const paths = preferredPath
    ? [preferredPath]
    : ["/predict", "/api/diagnose"];
  const timeoutMs = aiEngineFetchTimeoutMs();
  const errors = [];

  for (const path of paths) {
    const endpointPath = path.startsWith("/") ? path : `/${path}`;
    const url = `${normalizedBase}${endpointPath}`;
    const maxAttempts = endpointPath === "/api/diagnose" ? 5 : 1;
    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      let response;
      try {
        const bodyPayload = endpointPath === "/api/diagnose" ? toColabDiagnosisPayload(payload, attempt) : payload;
        const init = {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            // Required by ngrok free domains to bypass browser interstitial.
            "ngrok-skip-browser-warning": "true",
          },
          body: JSON.stringify(bodyPayload),
        };
        if (typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function") {
          init.signal = AbortSignal.timeout(timeoutMs);
        }
        response = await fetch(url, init);
      } catch (error) {
        const name = error?.name || "";
        if (name === "TimeoutError" || name === "AbortError") {
          throw new ValidationError(
            `AI engine request timed out after ${Math.round(timeoutMs / 1000)}s. ` +
              "The external model may be loading or generating slowly; increase AI_ENGINE_TIMEOUT_MS if needed.",
          );
        }
        errors.push(`Could not connect to ${url}: ${error?.message || "fetch failed"}`);
        break;
      }

      if (response.status === 404) {
        errors.push(`Endpoint not found at ${url}`);
        break;
      }

      if (!response.ok) {
        const text = await response.text();
        if (attempt < maxAttempts && endpointPath === "/api/diagnose" && shouldRetryColabResponse(response.status, text)) {
          logger.warn("Colab diagnose returned invalid JSON output; retrying", {
            url,
            attempt,
            status: response.status,
          });
          // brief backoff to avoid hitting the same transient generation state repeatedly
          await new Promise((resolve) => setTimeout(resolve, 350 * attempt));
          continue;
        }
        throw new ValidationError(
          `AI engine request failed (${response.status}) at ${url}: ${text || "Unknown error"}`,
        );
      }

      const json = await response.json();
      return normalizeExternalDiagnosisResponse(json);
    }
  }

  throw new ValidationError(
    `AI engine endpoint mismatch. Tried ${paths.join(", ")} at ${normalizedBase}. ${errors.join(" | ")}`,
  );
}

function calculateAge(dateOfBirth) {
  if (!dateOfBirth) return null;
  const dob = new Date(dateOfBirth);
  if (Number.isNaN(dob.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - dob.getFullYear();
  const m = now.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < dob.getDate())) age -= 1;
  return age;
}

async function getAssignedPatient(doctorUserId, patientId) {
  const patient = await prisma.patient.findUnique({
    where: { id: patientId },
    select: {
      id: true,
      fullName: true,
      dateOfBirth: true,
      gender: true,
      bloodGroup: true,
      weight: true,
      allergies: true,
      chronicDiseases: true,
      assignedDoctorId: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!patient) throw new ValidationError("Patient not found");
  if (patient.assignedDoctorId !== doctorUserId) {
    throw new ValidationError("You can only request support for your assigned patients");
  }
  return patient;
}

async function getDifferentialForAssignedPatient(doctorUserId, patientId) {
  const patient = await getAssignedPatient(doctorUserId, patientId);

  const payload = {
    patient: {
      id: patient.id,
      fullName: patient.fullName,
      dateOfBirth: patient.dateOfBirth,
      gender: patient.gender,
      bloodGroup: patient.bloodGroup,
      weight: patient.weight ?? undefined,
      allergies: patient.allergies,
      chronicDiseases: patient.chronicDiseases,
    },
  };

  const external = await requestExternalAiEngine(payload);
  logger.info("Clinical differential generated from ai-engine", {
    patientId,
    doctorUserId,
  });
  return {
    source: "ai-engine",
    generatedAt: new Date().toISOString(),
    patientId: patient.id,
    differentials: external.differentials,
    explanation: external.explanation || null,
    disclaimer:
      "Clinical decision support only. Use physician judgment and local protocols before diagnosis or treatment.",
  };
}

async function runDiagnosisForAssignedPatient(doctorUserId, payload) {
  const patient = await getAssignedPatient(doctorUserId, Number(payload.patientId));
  const age = Number.isFinite(Number(payload.age))
    ? Number(payload.age)
    : calculateAge(patient.dateOfBirth);
  const gender = payload.gender || patient.gender || "OTHER";
  const chiefComplaint = String(payload.chiefComplaint || "").trim();
  const symptoms = Array.isArray(payload.symptoms)
    ? payload.symptoms.map((s) => String(s).trim()).filter(Boolean)
    : [];

  if (!chiefComplaint) throw new ValidationError("chiefComplaint is required");
  if (!symptoms.length) throw new ValidationError("At least one symptom is required");

  const vitals = String(payload.vitals || "").trim();

  const aiPayload = {
    patient: {
      id: patient.id,
      fullName: patient.fullName,
      dateOfBirth: patient.dateOfBirth,
      gender,
      age,
      bloodGroup: patient.bloodGroup,
      weight: patient.weight ?? undefined,
      allergies: patient.allergies,
      chronicDiseases: patient.chronicDiseases,
    },
    clinicalInput: {
      chiefComplaint,
      symptoms,
      vitals,
      additionalNotes: payload.additionalNotes || "",
    },
  };

  const external = await requestExternalAiEngine(aiPayload);
  const top3 = (external.differentials || []).slice(0, 3).map((d, i) => ({
    rank: i + 1,
    diagnosis: d.diagnosis,
    confidence: d.confidence,
    reasoning: d.reasoning || null,
    evidenceFor: d.evidenceFor || [],
    evidenceAgainst: d.evidenceAgainst || [],
    recommendedNextTests: d.recommendedNextTests || [],
    urgency: d.urgency || "routine",
  }));

  return {
    source: "ai-engine",
    generatedAt: new Date().toISOString(),
    patientId: patient.id,
    patientSnapshot: {
      fullName: patient.fullName,
      age,
      gender,
      bloodGroup: patient.bloodGroup,
      weight: patient.weight ?? null,
    },
    inputs: { chiefComplaint, symptoms, vitals, additionalNotes: payload.additionalNotes || "" },
    differentials: top3,
    investigations: external.investigations || [],
    urgentFlags: external.urgentFlags || [],
    treatmentGuidance: external.treatmentGuidance || null,
    followUp: external.followUp || null,
    explanation: external.explanation || null,
    disclaimer:
      "Clinical decision support only. Use physician judgment and local protocols before diagnosis or treatment.",
  };
}

module.exports = {
  getDifferentialForAssignedPatient,
  runDiagnosisForAssignedPatient,
};
