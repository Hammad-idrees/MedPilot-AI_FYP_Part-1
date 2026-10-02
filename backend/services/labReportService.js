const crypto = require("crypto");
const fs = require("fs/promises");
const path = require("path");
const prisma = require("../utils/prisma");
const logger = require("../utils/logger");
const { AppError, ValidationError } = require("../utils/errors");

const UPLOAD_DIR = path.join(__dirname, "..", "uploads", "lab-reports");
const EXTENSIONS = {
  "application/pdf": ".pdf",
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};
const FLAGS = { normal: "NORMAL", low: "LOW", high: "HIGH", unknown: "UNKNOWN" };

function ocrBaseUrl() {
  return (process.env.OCR_SERVICE_URL || "http://localhost:8002").replace(/\/$/, "");
}

function ocrTimeoutMs() {
  const n = Number(process.env.OCR_TIMEOUT_MS);
  return Number.isFinite(n) && n > 0 ? n : 180_000;
}

async function callOcr(endpoint, init) {
  const url = `${ocrBaseUrl()}${endpoint}`;
  let response;
  try {
    response = await fetch(url, { ...init, signal: AbortSignal.timeout(ocrTimeoutMs()) });
  } catch (error) {
    if (error?.name === "TimeoutError" || error?.name === "AbortError") {
      throw new AppError("OCR service timed out while reading the report. Try a smaller or clearer file.", 504);
    }
    throw new AppError(
      `OCR service is not reachable at ${ocrBaseUrl()}. Start it from the ocr-service folder (see ocr-service/README.md).`,
      502,
    );
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const detail = typeof data?.detail === "string" ? data.detail : `OCR service returned ${response.status}`;
    if (response.status === 400 || response.status === 413) throw new ValidationError(detail);
    logger.warn("ocr: upstream error", { url, status: response.status, data });
    throw new AppError(`OCR failed: ${detail}`, 502);
  }
  return data;
}

function finiteOrNull(n) {
  return typeof n === "number" && Number.isFinite(n) ? n : null;
}

function toResultData(row, index, patientId) {
  return {
    patientId,
    testCode: row.testCode || null,
    testName: String(row.testName || "").trim().slice(0, 120),
    valueText: String(row.value ?? "").trim().slice(0, 60),
    value: finiteOrNull(row.numericValue),
    unit: row.unit ? String(row.unit).slice(0, 40) : null,
    referenceRange: row.referenceRange ? String(row.referenceRange).slice(0, 60) : null,
    refLow: finiteOrNull(row.refLow),
    refHigh: finiteOrNull(row.refHigh),
    flag: FLAGS[row.status] || "UNKNOWN",
    confidence: finiteOrNull(row.confidence),
    sortOrder: index,
  };
}

function metadataData(metadata = {}) {
  const clean = (v) => (v == null || String(v).trim() === "" ? null : String(v).trim().slice(0, 160));
  return {
    reportType: clean(metadata.reportType),
    labName: clean(metadata.labName),
    reportDate: clean(metadata.labDate),
    referringPhysician: clean(metadata.referringPhysician),
  };
}

// Shape matches what the receptionist OCR page renders: { metadata, confidence, rows }.
function formatReport(report) {
  return {
    id: report.id,
    patientId: report.patientId,
    status: report.status,
    originalFileName: report.originalFileName,
    mimeType: report.mimeType,
    fileSize: report.fileSize,
    ocrSource: report.ocrSource,
    confidence: report.ocrConfidence,
    createdAt: report.createdAt,
    verifiedAt: report.verifiedAt,
    metadata: {
      reportType: report.reportType,
      labName: report.labName,
      labDate: report.reportDate,
      referringPhysician: report.referringPhysician,
    },
    rows: (report.results || []).map((r) => ({
      id: r.id,
      testCode: r.testCode,
      testName: r.testName,
      value: r.valueText,
      numericValue: r.value,
      unit: r.unit || "",
      referenceRange: r.referenceRange || "",
      refLow: r.refLow,
      refHigh: r.refHigh,
      status: r.flag.toLowerCase(),
      confidence: r.confidence,
    })),
  };
}

const withResults = { results: { orderBy: { sortOrder: "asc" } } };

async function getPatientOrFail(patientId) {
  const patient = await prisma.patient.findUnique({
    where: { id: Number(patientId) },
    select: { id: true, gender: true, assignedDoctorId: true },
  });
  if (!patient) throw new ValidationError("Patient not found");
  return patient;
}

async function extractReport(uploaderId, patientId, file) {
  if (!file) throw new ValidationError("No file provided. Send the report under the key 'file'.");
  const patient = await getPatientOrFail(patientId);

  const form = new FormData();
  form.append("file", new Blob([file.buffer], { type: file.mimetype }), file.originalname || "report");
  form.append("sex", patient.gender);
  const ocr = await callOcr("/extract", { method: "POST", body: form });

  const storedFileName = `${crypto.randomUUID()}${EXTENSIONS[file.mimetype] || ""}`;
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  await fs.writeFile(path.join(UPLOAD_DIR, storedFileName), file.buffer);

  try {
    const report = await prisma.labDocument.create({
      data: {
        patientId: patient.id,
        uploadedById: uploaderId,
        originalFileName: (file.originalname || "report").slice(0, 200),
        storedFileName,
        mimeType: file.mimetype,
        fileSize: file.size,
        ...metadataData(ocr.metadata),
        ocrConfidence: finiteOrNull(ocr.confidence),
        ocrSource: ocr.source || null,
        rawText: ocr.rawText || null,
        results: { create: (ocr.rows || []).map((row, i) => toResultData(row, i, patient.id)) },
      },
      include: withResults,
    });
    logger.info("Lab report extracted", { reportId: report.id, patientId: patient.id, rows: report.results.length });
    return formatReport(report);
  } catch (error) {
    await fs.unlink(path.join(UPLOAD_DIR, storedFileName)).catch(() => {});
    throw error;
  }
}

async function verifyReport(reportId, { patientId, metadata, rows }) {
  const existing = await prisma.labDocument.findUnique({ where: { id: reportId }, select: { id: true, patientId: true } });
  if (!existing) throw new ValidationError("Lab report not found");

  const patient = await getPatientOrFail(patientId ?? existing.patientId);
  const { rows: evaluated } = await callOcr("/evaluate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      sex: patient.gender,
      rows: rows.map((r) => ({
        testName: String(r.testName).trim(),
        value: String(r.value ?? "").trim(),
        unit: r.unit ? String(r.unit).trim() : "",
        referenceRange: r.referenceRange ? String(r.referenceRange).trim() : "",
        confidence: finiteOrNull(r.confidence),
      })),
    }),
  });

  const report = await prisma.labDocument.update({
    where: { id: reportId },
    data: {
      patientId: patient.id,
      ...(metadata ? metadataData(metadata) : {}),
      status: "VERIFIED",
      verifiedAt: new Date(),
      results: {
        deleteMany: {},
        create: evaluated.map((row, i) => toResultData(row, i, patient.id)),
      },
    },
    include: withResults,
  });

  logger.info("Lab report verified", { reportId, patientId: patient.id, rows: report.results.length });
  return formatReport(report);
}

async function assertCanView(user, patient) {
  if (user.role === "DOCTOR" && patient.assignedDoctorId !== user.id) {
    throw new ValidationError("You can only view lab reports for your assigned patients");
  }
}

async function listVerifiedForPatient(patientId) {
  const reports = await prisma.labDocument.findMany({
    where: { patientId, status: "VERIFIED" },
    include: withResults,
    orderBy: { createdAt: "desc" },
  });
  return reports.map(formatReport);
}

async function listForPatient(user, patientId, status) {
  const patient = await getPatientOrFail(patientId);
  await assertCanView(user, patient);

  // Doctors only ever see reviewed data.
  const effectiveStatus = user.role === "DOCTOR" ? "VERIFIED" : status;
  const reports = await prisma.labDocument.findMany({
    where: { patientId: patient.id, ...(effectiveStatus ? { status: effectiveStatus } : {}) },
    include: withResults,
    orderBy: { createdAt: "desc" },
  });
  return reports.map(formatReport);
}

async function getReportFile(user, reportId) {
  const report = await prisma.labDocument.findUnique({
    where: { id: reportId },
    select: { patientId: true, status: true, storedFileName: true, mimeType: true, originalFileName: true },
  });
  if (!report) throw new ValidationError("Lab report not found");
  const patient = await getPatientOrFail(report.patientId);
  await assertCanView(user, patient);
  if (user.role === "DOCTOR" && report.status !== "VERIFIED") throw new ValidationError("Lab report not found");

  return {
    absolutePath: path.join(UPLOAD_DIR, path.basename(report.storedFileName)),
    mimeType: report.mimeType,
    originalFileName: report.originalFileName,
  };
}

async function deleteReport(reportId) {
  const report = await prisma.labDocument.findUnique({ where: { id: reportId }, select: { id: true, storedFileName: true } });
  if (!report) throw new ValidationError("Lab report not found");
  await prisma.labDocument.delete({ where: { id: reportId } });
  await fs.unlink(path.join(UPLOAD_DIR, path.basename(report.storedFileName))).catch(() => {});
  logger.info("Lab report deleted", { reportId });
}

module.exports = {
  extractReport,
  verifyReport,
  listForPatient,
  listVerifiedForPatient,
  getReportFile,
  deleteReport,
};
