// Shared building blocks for the printable documents (prescription, consultation note), so they look alike
// and share one set of safety behaviour: unknown characters never garble a page and no cell can outgrow one.
//
// Text is drawn in the standard PDF font wherever that is enough, so ordinary documents are unchanged and embed no
// font. Characters beyond Latin-1 use the bundled Noto fonts (assets/fonts, SIL OFL): Noto Naskh Arabic for Arabic
// script (Urdu, Arabic, Persian, Pashto, Sindhi) and Noto Sans for Latin Extended, Greek and Cyrillic. Anything no
// bundled font covers prints as "?". Lines that contain Arabic script are laid out by utils/pdfBidi.js (see there).
const path = require("path");
const fontkit = require("fontkit");
const PDFDocument = require("pdfkit");
const { isArabicScript, hasArabic, splitRuns, baseIsRtl, wrapLogical, visualItems, ZERO_WIDTH_JOINERS } = require("./pdfBidi");

const MARGIN = 50;
const MAX_CELL_CHARS = 120;
const FOOTER_RESERVE = 120;

const FONT_DIR = path.join(__dirname, "..", "assets", "fonts");
const FONT_FILES = {
  "Noto-Naskh": "NotoNaskhArabic-Regular.ttf",
  "Noto-Naskh-Bold": "NotoNaskhArabic-Bold.ttf",
  "Noto-Sans": "NotoSans-Regular.ttf",
  "Noto-Sans-Bold": "NotoSans-Bold.ttf",
};
const FACE_NAME = {
  standard: { regular: "Helvetica", bold: "Helvetica-Bold" },
  naskh: { regular: "Noto-Naskh", bold: "Noto-Naskh-Bold" },
  sans: { regular: "Noto-Sans", bold: "Noto-Sans-Bold" },
};

const DRUG_COLUMNS = [
  { key: "drugName", label: "Medication", width: 150 },
  { key: "dose", label: "Dose", width: 70 },
  { key: "route", label: "Route", width: 55 },
  { key: "frequency", label: "Frequency", width: 105 },
  { key: "duration", label: "Duration", width: 85 },
];

// ── characters and fonts ─────────────────────────────────────────────────────────────────────────

// Noto Sans is only trusted for the scripts it is bundled for. It also holds a few glyphs of scripts that need complex
// shaping (Devanagari, for one), and drawing those unshaped would look right to nobody, so they stay "?".
const SANS_SCRIPTS = [
  [0x0100, 0x02ff], // Latin Extended-A and B, IPA and modifier letters
  [0x0300, 0x036f], // combining accents
  [0x0370, 0x03ff], // Greek
  [0x0400, 0x052f], // Cyrillic
  [0x1e00, 0x1eff], // Latin Extended Additional (Vietnamese)
  [0x2000, 0x206f], // general punctuation (dashes, quotes, bullet)
  [0x20a0, 0x20cf], // currency
  [0x2100, 0x214f], // letterlike symbols
  [0x2190, 0x21ff], // arrows
  [0x2200, 0x22ff], // mathematical operators (>=, <=, plus or minus)
];

const isSansScript = (cp) => SANS_SCRIPTS.some(([from, to]) => cp >= from && cp <= to);
const isLatin1 = (cp) => (cp >= 0x20 && cp <= 0x7e) || (cp >= 0xa0 && cp <= 0xff);

// Loaded on first use only: a document in plain Latin text never touches the font files.
const coverage = {};
function glyphSource(key) {
  if (!coverage[key]) coverage[key] = fontkit.openSync(path.join(FONT_DIR, FONT_FILES[key]));
  return coverage[key];
}
const naskhHas = (cp) => glyphSource("Noto-Naskh").hasGlyphForCodePoint(cp);
const sansHas = (cp) => glyphSource("Noto-Sans").hasGlyphForCodePoint(cp);

// Keeps what a bundled font can draw and replaces the rest with "?", so a page is never garbled or full of boxes.
// Line breaks and tabs become spaces: a stored value must not be able to break the layout.
const safe = (value) => {
  const text = String(value ?? "").replace(/[\r\n\t]+/g, " ");
  let out = "";
  for (const ch of text) {
    const cp = ch.codePointAt(0);
    if (isLatin1(cp) || ZERO_WIDTH_JOINERS.has(cp)) out += ch;
    else if (isArabicScript(cp)) out += naskhHas(cp) ? ch : "?";
    else out += isSansScript(cp) && sansHas(cp) ? ch : "?";
  }
  return out;
};

// Which face draws each run: the standard font for Latin-1, Noto Sans if the run needs more than that.
function fontPlan(text) {
  return splitRuns(text).map(({ text: run, arabic }) => ({
    text: run,
    font: arabic ? "naskh" : [...run].some((ch) => ch.codePointAt(0) > 0xff) ? "sans" : "standard",
  }));
}

const faceName = (font, bold) => FACE_NAME[font][bold ? "bold" : "regular"];

function dominantFont(plan) {
  if (plan.some((s) => s.font === "naskh")) return "naskh";
  if (plan.some((s) => s.font === "sans")) return "sans";
  return "standard";
}

// ── drawing ──────────────────────────────────────────────────────────────────────────────────────

function widthOfPlan(doc, text, { bold, size }) {
  return fontPlan(text).reduce((sum, segment) => {
    doc.font(faceName(segment.font, bold)).fontSize(size);
    return sum + doc.widthOfString(segment.text);
  }, 0);
}

// Lines containing Arabic script: wrapped in logical order, reordered per line, each word drawn at a computed position.
// A right-to-left paragraph with a known width is right-aligned, as Urdu readers expect.
function putBidi(doc, text, x, y, { bold, size, color, width, indent = 0 }) {
  const left = x ?? doc.x;
  const startX = left + indent;
  const startY = y ?? doc.y;
  const available = (width ?? doc.page.width - doc.page.margins.right - left) - indent;
  const style = { bold, size };
  const rtl = baseIsRtl(text);
  const lines = wrapLogical(text, available, (s) => widthOfPlan(doc, s, style));

  doc.font(faceName("naskh", bold)).fontSize(size);
  const lineHeight = doc.currentLineHeight(true);

  lines.forEach((line, row) => {
    const items = visualItems(line, rtl).map((item) => ({ ...item, width: widthOfPlan(doc, item.text, style) }));
    const total = items.reduce((sum, item) => sum + item.width, 0);
    let cursor = rtl && width !== undefined ? startX + available - total : startX;
    for (const item of items) {
      if (!item.space) {
        // an Arabic word is one piece; a Latin run that needs two fonts (rare) is drawn piece by piece
        for (const segment of item.arabic ? [{ text: item.text, font: "naskh" }] : fontPlan(item.text)) {
          doc.font(faceName(segment.font, bold)).fontSize(size).fillColor(color ?? "#000000");
          doc.text(segment.text, cursor, startY + row * lineHeight, { lineBreak: false });
          cursor += doc.widthOfString(segment.text);
        }
      } else cursor += item.width;
    }
  });
  doc.x = left;
  doc.y = startY + Math.max(lines.length, 1) * lineHeight;
}

/**
 * Draws text with the right font for each run. `x` and `y` may be omitted to continue from the cursor.
 * Options: bold, size, color, width, indent, align, and any pdfkit text option for text without Arabic script.
 */
function put(doc, value, x, y, { bold = false, size = 10, color, continued = false, indent = 0, ...textOptions } = {}) {
  const text = safe(value);
  if (hasArabic(text)) {
    putBidi(doc, text, x, y, { bold, size, color, width: textOptions.width, indent });
    return;
  }

  const plan = fontPlan(text);
  doc.fontSize(size);
  if (color) doc.fillColor(color);
  if (plan.length === 0) plan.push({ text: "", font: "standard" });

  plan.forEach((segment, index) => {
    doc.font(faceName(segment.font, bold));
    const last = index === plan.length - 1;
    const options = { ...textOptions, ...(indent ? { indent } : {}), continued: last ? continued : true };
    if (index === 0 && x !== undefined) doc.text(segment.text, x, y, options);
    else doc.text(segment.text, options);
  });
}

// A label and its value on one line. The value starts where the label ends; it is placed explicitly rather than with
// pdfkit's "continued" text, which cannot reorder right-to-left values.
function putPair(doc, label, value, labelStyle, valueStyle, x = MARGIN) {
  const y = doc.y;
  const labelText = safe(label);
  put(doc, labelText, x, y, labelStyle);
  const labelWidth = widthOfPlan(doc, labelText, { bold: Boolean(labelStyle.bold), size: labelStyle.size ?? 10 });
  const labelBottom = doc.y;
  put(doc, value, x + labelWidth, y, { ...valueStyle, width: doc.page.width - doc.page.margins.right - x - labelWidth });
  doc.y = Math.max(doc.y, labelBottom);
  doc.x = x;
}

function measure(doc, value, width, { bold = false, size = 10 } = {}) {
  const text = safe(value);
  if (hasArabic(text)) {
    const lines = wrapLogical(text, width, (s) => widthOfPlan(doc, s, { bold, size })).length;
    doc.font(faceName("naskh", bold)).fontSize(size);
    return Math.max(lines, 1) * doc.currentLineHeight(true);
  }
  doc.font(faceName(dominantFont(fontPlan(text)), bold)).fontSize(size);
  return doc.heightOfString(text, { width });
}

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
  // Registering is free: a font is only embedded in the file if some text actually uses it.
  for (const [name, file] of Object.entries(FONT_FILES)) doc.registerFont(name, path.join(FONT_DIR, file));
  const chunks = [];
  const done = new Promise((resolve, reject) => {
    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });
  return { doc, done };
}

function drawLetterhead(doc, subtitle) {
  put(doc, "MedPilot AI", undefined, undefined, { bold: true, size: 20, color: "#1d4ed8" });
  put(doc, subtitle || "Clinical decision support", undefined, undefined, { size: 10, color: "#475569" });
  doc.moveTo(MARGIN, doc.y + 6).lineTo(doc.page.width - MARGIN, doc.y + 6).strokeColor("#1d4ed8").lineWidth(1.5).stroke();
  doc.moveDown(1.2);
}

function drawTitle(doc, title, meta) {
  putPair(doc, title, `   ${meta}`, { bold: true, size: 14, color: "#0f172a" }, { size: 10, color: "#64748b" });
  doc.moveDown(0.6);
}

function drawDetails(doc, rows) {
  rows.forEach(([label, value]) => {
    putPair(doc, `${label}: `, value, { bold: true, size: 10, color: "#64748b" }, { size: 10, color: "#0f172a" });
  });
}

function drawSectionHeading(doc, text) {
  ensureRoom(doc, 60);
  doc.moveDown(1);
  put(doc, text, MARGIN, doc.y, { bold: true, size: 11, color: "#0f172a" });
  doc.moveDown(0.2);
}

function drawParagraph(doc, text, { italic = false, color = "#334155", size = 10 } = {}) {
  // Italic has no Noto counterpart here, so it is only applied where the standard font draws the text.
  const plain = safe(text);
  const standardOnly = fontPlan(plain).every((s) => s.font === "standard");
  if (italic && standardOnly) doc.font("Helvetica-Oblique").fontSize(size).fillColor(color).text(plain, MARGIN, doc.y, { width: doc.page.width - MARGIN * 2 });
  else put(doc, plain, MARGIN, doc.y, { size, color, width: doc.page.width - MARGIN * 2 });
}

function drawBullets(doc, items) {
  items.forEach((item) => {
    ensureRoom(doc, 30);
    put(doc, `-  ${item}`, MARGIN + 6, doc.y, { size: 10, color: "#0f172a", width: doc.page.width - MARGIN * 2 - 6 });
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
    const style = { bold: header, size: header ? 8 : 10, color: header ? "#64748b" : "#0f172a" };
    const heights = cells.map((text, i) => measure(doc, cell(text), columns[i].width - 6, style));
    const rowHeight = Math.max(...heights) + 8;
    const atPageTop = y <= doc.page.margins.top + 1;
    if (!atPageTop && y + rowHeight > doc.page.height - FOOTER_RESERVE) {
      doc.addPage();
      return drawRow(cells, { header });
    }
    cells.forEach((text, i) => {
      put(doc, cell(text), x, y, { ...style, width: columns[i].width - 6 });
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
      put(doc, `Note (${drug.drugName}): ${drug.notes}`, MARGIN + 8, doc.y, { size: 9, color: "#475569", width: 440 });
    });
  doc.x = MARGIN;
}

function drawSafetySection(doc, review) {
  if (!review) return;
  const { summary, flags = [] } = review;
  doc.moveDown(1);
  put(doc, "Safety review", MARGIN, doc.y, { bold: true, size: 11, color: "#0f172a" });
  put(
    doc,
    summary.total === 0
      ? "No interaction, allergy, contraindication, duplication or dosing flags were raised."
      : `${summary.critical} critical, ${summary.warning} warning, ${summary.info} informational flag(s) were raised.`,
    MARGIN,
    doc.y,
    { size: 9, color: "#334155" },
  );

  flags
    .filter((f) => f.severity !== "info")
    .forEach((flag) => {
      doc.moveDown(0.3);
      putPair(
        doc,
        `${String(flag.severity).toUpperCase()}  `,
        flag.message,
        { bold: true, size: 8, color: flag.severity === "critical" ? "#b91c1c" : "#b45309" },
        { size: 8, color: "#334155" },
      );
      if (flag.overrideReason) {
        put(doc, `Acknowledged by prescriber: ${flag.overrideReason}`, MARGIN, doc.y, { size: 8, color: "#475569", indent: 12 });
      }
    });
}

function drawSignatureAndFooter(doc, doctorName, disclaimer) {
  ensureRoom(doc, 90);
  doc.moveDown(2.5);
  const y = doc.y;
  doc.moveTo(MARGIN, y).lineTo(MARGIN + 180, y).strokeColor("#0f172a").lineWidth(0.7).stroke();
  put(doc, `Dr. ${doctorName}`, MARGIN, y + 4, { size: 9, color: "#475569" });
  put(doc, disclaimer, MARGIN, doc.page.height - 70, { size: 7.5, color: "#94a3b8", width: doc.page.width - MARGIN * 2, align: "center" });
}

module.exports = {
  MARGIN,
  safe,
  splitRuns,
  fontPlan,
  put,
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
