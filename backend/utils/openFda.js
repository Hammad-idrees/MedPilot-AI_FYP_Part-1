// Pure helpers for the openFDA drug-label lookup (https://open.fda.gov/apis/drug/label/). No network here.
//
// The label is the manufacturer's FDA-approved prescribing information. MedPilot shows a few of its sections for a drug its own
// safety rules do not know. It is reference text, never a clearance: a drug with no flags in the label is not thereby safe, and a
// drug with no label found has simply not been looked at.

const MAX_NAME_LENGTH = 60;
const MAX_SECTION_CHARS = 2000;
const NAME_PATTERN = /^[\p{L}\p{N}][\p{L}\p{N} .'\-/+]*$/u;

// The sections worth showing a prescriber, in the order they are shown.
const SECTIONS = [
  { key: "boxed_warning", title: "Boxed warning" },
  { key: "contraindications", title: "Contraindications" },
  { key: "drug_interactions", title: "Drug interactions" },
  { key: "warnings_and_cautions", title: "Warnings and precautions", alternatives: ["warnings", "warnings_and_precautions"] },
];

/** The drug name as it will be searched for, or null if it is not a plausible drug name. Only this ever leaves the server. */
function normalizeDrugName(raw) {
  const text = String(raw ?? "").replace(/\s+/g, " ").trim();
  if (text.length < 2 || text.length > MAX_NAME_LENGTH) return null;
  return NAME_PATTERN.test(text) ? text : null;
}

// openFDA search syntax: a quoted phrase. Quotes and backslashes cannot occur after normalizeDrugName, but are removed anyway.
const quoted = (name) => `"${name.replace(/["\\]/g, "")}"`;

function buildLabelQuery(name) {
  const phrase = quoted(name);
  return `openfda.generic_name:${phrase} OR openfda.brand_name:${phrase} OR openfda.substance_name:${phrase}`;
}

const clean = (text) =>
  String(text)
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

function sectionText(value) {
  const parts = (Array.isArray(value) ? value : [value]).filter((part) => typeof part === "string");
  const text = clean(parts.join(" "));
  if (!text) return null;
  return text.length > MAX_SECTION_CHARS ? `${text.slice(0, MAX_SECTION_CHARS - 1)}…` : text;
}

const names = (value) => (Array.isArray(value) ? value.filter((v) => typeof v === "string").map((v) => clean(v).slice(0, 80)).slice(0, 5) : []);

// "20240315" -> "2024-03-15"
const effectiveDate = (value) => (/^\d{8}$/.test(String(value)) ? `${value.slice(0, 4)}-${value.slice(4, 6)}-${value.slice(6, 8)}` : null);

// A DailyMed page for the label. The id is checked, because it ends up in a link the browser can follow.
const SET_ID = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
const labelUrl = (setId) => (SET_ID.test(String(setId)) ? `https://dailymed.nlm.nih.gov/dailymed/lookup.cfm?setid=${setId}` : null);

/** Turns an openFDA label response into what the page shows. `found` is false when openFDA has no label for the name. */
function parseLabelResponse(body, name) {
  const label = Array.isArray(body?.results) ? body.results.find((item) => item && typeof item === "object") : null;
  if (!label) return { drug: name, found: false, sections: [] };

  const sections = [];
  for (const { key, title, alternatives = [] } of SECTIONS) {
    const text = [key, ...alternatives].map((field) => sectionText(label[field])).find(Boolean);
    if (text) sections.push({ key, title, text });
  }
  const openfda = label.openfda && typeof label.openfda === "object" ? label.openfda : {};
  return {
    drug: name,
    found: true,
    genericNames: names(openfda.generic_name),
    brandNames: names(openfda.brand_name),
    effectiveDate: effectiveDate(label.effective_time),
    url: labelUrl(Array.isArray(openfda.spl_set_id) ? openfda.spl_set_id[0] : openfda.spl_set_id),
    sections,
  };
}

module.exports = { normalizeDrugName, buildLabelQuery, parseLabelResponse, MAX_NAME_LENGTH, MAX_SECTION_CHARS, SECTIONS };
