const PDFDocument = require("pdfkit");
const { ageInYears } = require("../utils/labFlagging");

const MARGIN = 50;
const COLUMNS = [
  { key: "drugName", label: "Medication", width: 150 },
  { key: "dose", label: "Dose", width: 70 },
  { key: "route", label: "Route", width: 55 },
  { key: "frequency", label: "Frequency", width: 105 },
  { key: "duration", label: "Duration", width: 85 },
];

// Standard PDF fonts only cover Latin-1, so anything else is replaced rather than garbled.
const safe = (value) => String(value ?? "").replace(/[^\u0020-\u007e\u00a0-\u00ff]/g, "?");

// Table cells are capped so a single oversized value can never make a row taller than a page.
const MAX_CELL_CHARS = 120;
const cell = (value) => {
  const text = safe(value);
  return text.length > MAX_CELL_CHARS ? `${text.slice(0, MAX_CELL_CHARS - 1)}...` : text;
};

const parseJson = (text, fallback) => {
  try {
    return text ? JSON.parse(text) : fallback;
  } catch {
    return fallback;
  }
};

// Stored JSON is trusted only after its shape is checked; anything else prints as empty.
const asDrugList = (value) =>
  Array.isArray(value) ? value.filter((d) => d && typeof d === "object" && !Array.isArray(d)) : [];

function asReview(value) {
  if (!value || typeof value !== "object" || !value.summary || typeof value.summary !== "object") return null;
  return { summary: value.summary, flags: Array.isArray(value.flags) ? value.flags.filter((f) => f && typeof f === "object") : [] };
}

function drawDrugTable(doc, drugs) {
  const startX = MARGIN;
  const drawRow = (cells, { header = false } = {}) => {
    const y = doc.y;
    let x = startX;
    doc.font(header ? "Helvetica-Bold" : "Helvetica").fontSize(header ? 8 : 10).fillColor(header ? "#64748b" : "#0f172a");
    const heights = cells.map((text, i) => doc.heightOfString(cell(text), { width: COLUMNS[i].width - 6 }));
    const rowHeight = Math.max(...heights) + 8;
    const atPageTop = y <= doc.page.margins.top + 1;
    if (!atPageTop && y + rowHeight > doc.page.height - 120) {
      doc.addPage();
      return drawRow(cells, { header });
    }
    cells.forEach((text, i) => {
      doc.text(cell(text), x, y, { width: COLUMNS[i].width - 6 });
      x += COLUMNS[i].width;
    });
    doc.y = y + rowHeight;
    doc.moveTo(startX, doc.y - 3).lineTo(doc.page.width - MARGIN, doc.y - 3).strokeColor("#e2e8f0").lineWidth(0.5).stroke();
  };

  drawRow(COLUMNS.map((c) => c.label.toUpperCase()), { header: true });
  drugs.forEach((drug) => {
    drawRow(COLUMNS.map((c) => drug[c.key] || "-"));
    if (drug.notes) {
      doc.font("Helvetica-Oblique").fontSize(9).fillColor("#475569").text(`Note: ${safe(drug.notes)}`, startX + 8, doc.y - 2, { width: 440 });
      doc.x = startX;
      doc.moveDown(0.4);
    }
  });
}

function drawSafetySection(doc, review) {
  if (!review) return;
  const { summary, flags = [] } = review;
  doc.moveDown(1).font("Helvetica-Bold").fontSize(11).fillColor("#0f172a").text("Safety review");
  doc.font("Helvetica").fontSize(9).fillColor("#334155").text(
    summary.total === 0
      ? "No interaction, allergy, contraindication, duplication or dosing flags were raised."
      : `${summary.critical} critical, ${summary.warning} warning, ${summary.info} informational flag(s) were raised.`,
  );

  flags
    .filter((f) => f.severity !== "info")
    .forEach((flag) => {
      doc.moveDown(0.3).font("Helvetica-Bold").fontSize(8).fillColor(flag.severity === "critical" ? "#b91c1c" : "#b45309")
        .text(flag.severity.toUpperCase(), { continued: true })
        .font("Helvetica").fillColor("#334155").text(`  ${safe(flag.message)}`);
      if (flag.overrideReason) {
        doc.font("Helvetica-Oblique").fontSize(8).fillColor("#475569").text(`Acknowledged by prescriber: ${safe(flag.overrideReason)}`, { indent: 12 });
      }
    });
}

// Builds a printable prescription and resolves with the PDF bytes.
function renderPrescriptionPdf({ record, patient, doctor }) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: MARGIN, info: { Title: `Prescription ${record.id}`, Author: "MedPilot AI" } });
    const chunks = [];
    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const drugs = asDrugList(parseJson(record.drugs, []));
    const review = asReview(parseJson(record.safetyReview, null));
    const age = ageInYears(patient.dateOfBirth, record.createdAt);

    doc.font("Helvetica-Bold").fontSize(20).fillColor("#1d4ed8").text("MedPilot AI");
    doc.font("Helvetica").fontSize(10).fillColor("#475569").text(safe(doctor.hospital || "Clinical decision support"));
    doc.moveTo(MARGIN, doc.y + 6).lineTo(doc.page.width - MARGIN, doc.y + 6).strokeColor("#1d4ed8").lineWidth(1.5).stroke();
    doc.moveDown(1.2);

    doc.font("Helvetica-Bold").fontSize(14).fillColor("#0f172a").text("Prescription", { continued: true });
    doc.font("Helvetica").fontSize(10).fillColor("#64748b").text(`   No. ${record.id}  |  ${record.createdAt.toISOString().slice(0, 10)}`);
    doc.moveDown(0.6);

    const details = [
      ["Patient", patient.fullName],
      ["Age / sex", `${age} yrs / ${patient.gender.toLowerCase()}`],
      ["Weight", patient.weight ? `${patient.weight} kg` : "not recorded"],
      ["Allergies", patient.allergies || "none recorded"],
      ["Prescriber", `Dr. ${doctor.fullName}`],
    ];
    details.forEach(([label, value]) => {
      doc.font("Helvetica-Bold").fontSize(10).fillColor("#64748b").text(`${label}: `, { continued: true });
      doc.font("Helvetica").fillColor("#0f172a").text(safe(value));
    });

    doc.moveDown(1);
    drawDrugTable(doc, drugs);
    // Table cells are placed at absolute x positions, which leaves the cursor in the last column.
    doc.x = MARGIN;
    if (record.notes) doc.moveDown(0.8).font("Helvetica").fontSize(10).fillColor("#0f172a").text(`Notes: ${safe(record.notes)}`, MARGIN, doc.y);
    drawSafetySection(doc, review);

    doc.moveDown(2.5);
    const y = doc.y;
    doc.moveTo(MARGIN, y).lineTo(MARGIN + 180, y).strokeColor("#0f172a").lineWidth(0.7).stroke();
    doc.font("Helvetica").fontSize(9).fillColor("#475569").text(`Dr. ${safe(doctor.fullName)}`, MARGIN, y + 4);
    doc.fontSize(7.5).fillColor("#94a3b8").text(
      "Generated with decision-support software for academic demonstration. The prescribing physician is solely responsible for this prescription.",
      MARGIN,
      doc.page.height - 70,
      { width: doc.page.width - MARGIN * 2, align: "center" },
    );
    doc.end();
  });
}

module.exports = { renderPrescriptionPdf };
