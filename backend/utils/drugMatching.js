// Whole-word matching for drug and condition names. Plain substring matching
// confuses names ("pregnant" inside "not pregnant", short stems inside longer words).

// Brand names and spelling variants, normalised to the generic names used by the knowledge base.
// A value may expand to several tokens (a combination product matches each of its parts).
const ALIASES = {
  brufen: "ibuprofen",
  advil: "ibuprofen",
  nurofen: "ibuprofen",
  voltaren: "diclofenac",
  ponstan: "mefenamic acid",
  panadol: "paracetamol",
  tylenol: "paracetamol",
  calpol: "paracetamol",
  acetaminophen: "paracetamol",
  augmentin: "co amoxiclav",
  risek: "omeprazole",
  coumadin: "warfarin",
  glucophage: "metformin",
  lasix: "furosemide",
  zocor: "simvastatin",
  lipitor: "atorvastatin",
  norvasc: "amlodipine",
  zestril: "lisinopril",
  cozaar: "losartan",
  plavix: "clopidogrel",
  ventolin: "salbutamol",
  flagyl: "metronidazole",
  cipro: "ciprofloxacin",
  zithromax: "azithromycin",
  bactrim: "co trimoxazole",
  glyburide: "glibenclamide",
  cephalexin: "cefalexin",
  labetalol: "labetolol",
  sulpha: "sulfa",
  sulphonamide: "sulfa",
  // Co-trimoxazole is trimethoprim plus sulfamethoxazole, so it inherits both sets of rules.
  trimoxazole: "trimoxazole trimethoprim sulfamethoxazole",
};

const tokenize = (text) =>
  String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean)
    .flatMap((token) => (Object.hasOwn(ALIASES, token) ? ALIASES[token].split(" ") : [token]));

// "nsaids" in a record should match the class "nsaid"; only the haystack side may be plural.
const sameWord = (haystackWord, needleWord) =>
  haystackWord === needleWord ||
  (needleWord.length >= 4 && (haystackWord === `${needleWord}s` || haystackWord === `${needleWord}es`));

// Every index where `needle` tokens appear as a contiguous run in `haystack`.
function findPhrases(haystackTokens, needleText) {
  const needle = tokenize(needleText);
  const hits = [];
  if (needle.length === 0) return hits;
  for (let i = 0; i + needle.length <= haystackTokens.length; i += 1) {
    if (needle.every((token, j) => sameWord(haystackTokens[i + j], token))) hits.push(i);
  }
  return hits;
}

const containsPhrase = (haystackText, needleText) => findPhrases(tokenize(haystackText), needleText).length > 0;

const NEGATIONS = new Set(["no", "not", "without", "denies", "never"]);
const CLAUSE_BREAK = /[,;.\n]+/;

// True when at least one mention is not negated. Negation is only looked for inside the same
// clause, so "Hypertension, no surgeries, asthma" still counts asthma, while "not pregnant" does not.
function mentionsAffirmatively(haystackText, needleText) {
  return String(haystackText || "")
    .split(CLAUSE_BREAK)
    .some((clause) => {
      const tokens = tokenize(clause);
      return findPhrases(tokens, needleText).some(
        (at) => !tokens.slice(Math.max(0, at - 3), at).some((token) => NEGATIONS.has(token)),
      );
    });
}

// Normalised drug label used as the identity of a drug in flags and de-duplication.
const drugLabel = (drug) => tokenize(drug?.drugName || drug?.name || "").join(" ");

module.exports = { tokenize, containsPhrase, mentionsAffirmatively, drugLabel };
