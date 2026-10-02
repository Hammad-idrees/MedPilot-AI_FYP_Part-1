// Shared building blocks for the printable documents (prescription, consultation note), so they look alike
// and share one set of safety behaviour: unknown characters never garble a page and no cell can outgrow one.
const PDFDocument = require("pdfkit");

const MARGIN = 50;
const MAX_CELL_CHARS = 120;
const FOOTER_RESERVE = 120;

const DRUG_COLUMNS = [
  { key: "drugName", label: "Medication", width: 150 },
  { key: "dose", label: "Dose", width: 70 },
  { key: "route", label: "Route", width: 55 },
  { key: "frequency", label: "Frequency", width: 105 },
  { key: "duration", label: "Duration", width: 85 },
];

// Standard PDF fonts only cover Latin-1, so anything else is replaced rather than garbled.
const safe = (value) => String(value ?? "").replace(/[^ -~ -ÿ]/g, "?");

const truncate = (value, max) => {
  const text = safe(value);
  return text.length > max ? `${text.slice(0, max - 1)}...` : text;
};

// Table cells are capped so a single oversized value can never make a row taller than a page.
const cell = (value) => truncate(value, MAX_CELL_CHARS);

const parseJson = (text, fallback) => {
  try {
    return text ? JSON.parse(text) : fallback;
  } catch {
    return fallback;
  }
};

// Stored JSON is trusted only after its shape is checked; anything else prints as empty.
const isPlainObject = (value) => value && typeof value === "object" && !Array.isArray(value);
const asDrugList = (value) => (Array.isArray(value) ? value.filter(isPlainObject) : []);

function asReview(value) {
  if (!isPlainObject(value) || !isPlainObject(value.summary)) return null;
  return { summary: value.summary, flags: Array.isArray(value.flags) ? value.flags.filter(isPlainObject) : [] };
}

function startDocument(title, { compress = true } = {}) {
  const doc = new PDFDocument({ size: "A4", margin: MARGIN, compress, info: { Title: title, Author: "MedPilot AI" } });
  const chunks = [];
  const done = new Promise((resolve, reject) => {
    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });
  return { doc, done };
}

function drawLetterhead(doc, subtitle) {
  doc.font("Helvetica-Bold").fontSize(20).fillColor("#1d4ed8").text("MedPilot AI");
  doc.font("Helvetica").fontSize(10).fillColor("#475569").text(safe(subtitle || "Clinical decision support"));
  doc.moveTo(MARGIN, doc.y + 6).lineTo(doc.page.width - MARGIN, doc.y + 6).strokeColor("#1d4ed8").lineWidth(1.5).stroke();
  doc.moveDown(1.2);
}

function drawTitle(doc, title, meta) {
  doc.font("Helvetica-Bold").fontSize(14).fillColor("#0f172a").text(title, { continued: true });
  doc.font("Helvetica").fontSize(10).fillColor("#64748b").text(`   ${safe(meta)}`);
  doc.moveDown(0.6);
}

function drawDetails(doc, rows) {
  rows.forEach(([label, value]) => {
    doc.font("Helvetica-Bold").fontSize(10).fillColor("#64748b").text(`${label}: `, MARGIN, doc.y, { continued: true });
    doc.font("Helvetica").fillColor("#0f172a").text(safe(value));
  });
}

function drawSectionHeading(doc, text) {
  ensureRoom(doc, 60);
  doc.moveDown(1).font("Helvetica-Bold").fontSize(11).fillColor("#0f172a").text(text, MARGIN, doc.y);
  doc.moveDown(0.2);
}

function drawParagraph(doc, text, { italic = false, color = "#334155", size = 10 } = {}) {
  doc.font(italic ? "Helvetica-Oblique" : "Helvetica").fontSize(size).fillColor(color).text(safe(text), MARGIN, doc.y, {
    width: doc.page.width - MARGIN * 2,
  });
}

function drawBullets(doc, items) {
  items.forEach((item) => {
    ensureRoom(doc, 30);
    doc.font("Helvetica").fontSize(10).fillColor("#0f172a").text(`-  ${safe(item)}`, MARGIN + 6, doc.y, {
      width: doc.page.width - MARGIN * 2 - 6,
    });
  });
  doc.x = MARGIN;
}

// Start a new page when fewer than `needed` points remain above the footer area.
function ensureRoom(doc, needed) {
  if (doc.y + needed > doc.page.height - FOOTER_RESERVE) doc.addPage();
}

// A table of rows. columns: [{ label, width }]; rows: arrays of already-stringified cells.
function drawTable(doc, columns, rows) {
  const drawRow = (cells, { header = false } = {}) => {
    const y = doc.y;
    let x = MARGIN;
    doc.font(header ? "Helvetica-Bold" : "Helvetica").fontSize(header ? 8 : 10).fillColor(header ? "#64748b" : "#0f172a");
    const heights = cells.map((text, i) => doc.heightOfString(cell(text), { width: columns[i].width - 6 }));
    const rowHeight = Math.max(...heights) + 8;
    const atPageTop = y <= doc.page.margins.top + 1;
    if (!atPageTop && y + rowHeight > doc.page.height - FOOTER_RESERVE) {
      doc.addPage();
      return drawRow(cells, { header });
    }
    cells.forEach((text, i) => {
      doc.text(cell(text), x, y, { width: columns[i].width - 6 });
      x += columns[i].width;
    });
    doc.y = y + rowHeight;
    doc.moveTo(MARGIN, doc.y - 3).lineTo(doc.page.width - MARGIN, doc.y - 3).strokeColor("#e2e8f0").lineWidth(0.5).stroke();
  };

  drawRow(columns.map((c) => c.label.toUpperCase()), { header: true });
  rows.forEach((cells) => drawRow(cells));
  // Cells sit at absolute x positions, which leaves the cursor in the last column.
  doc.x = MARGIN;
}

function drawDrugTable(doc, drugs) {
  drawTable(
    doc,
    DRUG_COLUMNS,
    drugs.map((drug) => DRUG_COLUMNS.map((c) => drug[c.key] || "-")),
  );
  drugs
    .filter((drug) => drug.notes)
    .forEach((drug) => {
      doc.font("Helvetica-Oblique").fontSize(9).fillColor("#475569").text(`Note (${safe(drug.drugName)}): ${safe(drug.notes)}`, MARGIN + 8, doc.y, { width: 440 });
    });
  doc.x = MARGIN;
}

function drawSafetySection(doc, review) {
  if (!review) return;
  const { summary, flags = [] } = review;
  doc.moveDown(1).font("Helvetica-Bold").fontSize(11).fillColor("#0f172a").text("Safety review", MARGIN, doc.y);
  doc.font("Helvetica").fontSize(9).fillColor("#334155").text(
    summary.total === 0
      ? "No interaction, allergy, contraindication, duplication or dosing flags were raised."
      : `${summary.critical} critical, ${summary.warning} warning, ${summary.info} informational flag(s) were raised.`,
  );

  flags
    .filter((f) => f.severity !== "info")
    .forEach((flag) => {
      doc.moveDown(0.3).font("Helvetica-Bold").fontSize(8).fillColor(flag.severity === "critical" ? "#b91c1c" : "#b45309")
        .text(String(flag.severity).toUpperCase(), { continued: true })
        .font("Helvetica").fillColor("#334155").text(`  ${safe(flag.message)}`);
      if (flag.overrideReason) {
        doc.font("Helvetica-Oblique").fontSize(8).fillColor("#475569").text(`Acknowledged by prescriber: ${safe(flag.overrideReason)}`, { indent: 12 });
      }
    });
}

function drawSignatureAndFooter(doc, doctorName, disclaimer) {
  ensureRoom(doc, 90);
  doc.moveDown(2.5);
  const y = doc.y;
  doc.moveTo(MARGIN, y).lineTo(MARGIN + 180, y).strokeColor("#0f172a").lineWidth(0.7).stroke();
  doc.font("Helvetica").fontSize(9).fillColor("#475569").text(`Dr. ${safe(doctorName)}`, MARGIN, y + 4);
  doc.fontSize(7.5).fillColor("#94a3b8").text(disclaimer, MARGIN, doc.page.height - 70, {
    width: doc.page.width - MARGIN * 2,
    align: "center",
  });
}

module.exports = {
  MARGIN,
  safe,
  truncate,
  cell,
  parseJson,
  isPlainObject,
  asDrugList,
  asReview,
  startDocument,
  drawLetterhead,
  drawTitle,
  drawDetails,
  drawSectionHeading,
  drawParagraph,
  drawBullets,
  drawTable,
  drawDrugTable,
  drawSafetySection,
  drawSignatureAndFooter,
};
