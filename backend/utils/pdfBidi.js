// Line layout for text that mixes Arabic script (right to left) with Latin text (left to right). Pure functions: they know
// nothing about PDFs, only about strings and a function that measures them, so they can be tested directly.
//
// Why this exists: fontkit shapes and reverses a single Arabic word correctly, but pdfkit lays text out one space-separated
// piece at a time, in logical order, and leaves the space on the wrong side of each reversed piece. A phrase of two Urdu
// words therefore came out with the words in the wrong order. Here the order is decided per line and each word is drawn
// on its own.

const ARABIC_SCRIPT = [
  [0x0600, 0x06ff],
  [0x0750, 0x077f],
  [0x08a0, 0x08ff],
  [0xfb50, 0xfdff],
  [0xfe70, 0xfeff],
];
const ZERO_WIDTH_JOINERS = new Set([0x200c, 0x200d]);

const isArabicScript = (cp) => ARABIC_SCRIPT.some(([from, to]) => cp >= from && cp <= to);
// Arabic-Indic and Persian digits (and their decimal and thousands marks). They sit in the Arabic block but read left to
// right even inside Arabic text, so they must not be shaped (and reversed) together with the letters around them.
const isArabicDigit = (cp) => (cp >= 0x660 && cp <= 0x669) || (cp >= 0x6f0 && cp <= 0x6f9) || cp === 0x66b || cp === 0x66c;
// Spaces and joiners may sit inside an Arabic run; digits and Latin letters may not.
const isGlue = (cp) => cp === 0x20 || cp === 0xa0 || ZERO_WIDTH_JOINERS.has(cp);

const hasArabic = (text) => [...String(text ?? "")].some((ch) => isArabicScript(ch.codePointAt(0)));

// Splits text into runs in reading order: maximal Arabic-script runs (with the spaces and joiners between their
// letters), runs of Arabic digits, and everything else. Each Arabic run must be shaped as a unit so its letters join
// correctly; digit runs are drawn in the Arabic font but never reversed.
function splitRuns(text) {
  const chars = [...String(text ?? "")];
  const runs = [];
  let plain = "";
  const pushPlain = () => {
    if (plain) runs.push({ text: plain, arabic: false });
    plain = "";
  };
  let i = 0;
  while (i < chars.length) {
    const first = chars[i].codePointAt(0);
    if (isArabicDigit(first)) {
      let k = i;
      while (k < chars.length && isArabicDigit(chars[k].codePointAt(0))) k += 1;
      pushPlain();
      runs.push({ text: chars.slice(i, k).join(""), arabic: false, digits: true });
      i = k;
      continue;
    }
    if (!isArabicScript(first)) {
      plain += chars[i];
      i += 1;
      continue;
    }
    let end = i;
    let k = i;
    while (k < chars.length) {
      const cp = chars[k].codePointAt(0);
      if (isArabicScript(cp) && !isArabicDigit(cp)) {
        k += 1;
        end = k;
      } else if (isGlue(cp)) {
        k += 1;
      } else break;
    }
    pushPlain();
    runs.push({ text: chars.slice(i, end).join(""), arabic: true });
    i = end;
  }
  pushPlain();
  return runs;
}

// The paragraph's direction is that of its first letter: Urdu text is right to left, an English sentence quoting a
// name is left to right. Text with no letters at all is left to right.
function baseIsRtl(text) {
  for (const ch of String(text ?? "")) {
    const cp = ch.codePointAt(0);
    if (isArabicScript(cp)) return true;
    if (/\p{L}/u.test(ch)) return false;
  }
  return false;
}

// Greedy wrap on spaces, in logical order. `widthOf(string)` measures a string; a single word wider than the line is cut
// into pieces by letters (a table cell can be narrower than one Urdu word).
function wrapLogical(text, maxWidth, widthOf) {
  const lines = [];
  let line = "";
  const flush = () => {
    if (line.trim() !== "") lines.push(line.trimEnd());
    line = "";
  };

  for (const atom of String(text ?? "").split(/( +)/)) {
    if (atom === "") continue;
    const isSpace = atom.trim() === "";
    if (widthOf(line + atom) <= maxWidth) {
      if (!(isSpace && line === "")) line += atom;
      continue;
    }
    if (isSpace) {
      flush();
      continue;
    }
    flush();
    if (widthOf(atom) <= maxWidth) {
      line = atom;
      continue;
    }
    let piece = "";
    for (const ch of atom) {
      if (piece !== "" && widthOf(piece + ch) > maxWidth) {
        lines.push(piece);
        piece = "";
      }
      piece += ch;
    }
    line = piece;
  }
  flush();
  return lines;
}

// In a right-to-left line these pair up the other way round: the glyph for "(" is drawn as ")" and the reverse.
const MIRRORED = { "(": ")", ")": "(", "[": "]", "]": "[", "{": "}", "}": "{", "<": ">", ">": "<", "«": "»", "»": "«" };
const EDGE_NEUTRALS = /^([^\p{L}\p{N}]*)([\s\S]*?)([^\p{L}\p{N}]*)$/u;

// One wrapped line as the pieces to draw from left to right. Within an Arabic run the words are drawn in reverse order
// (each word is still shaped as one piece); in a right-to-left paragraph the runs themselves are reversed too, while
// Latin text keeps its own reading order. In such a paragraph the punctuation and spaces at the edge of a Latin run
// belong to the right-to-left side, so they move with it (and brackets are mirrored).
// Each piece carries `logical`, its position in reading order, and `actual` when the glyph drawn is not the character
// stored (a mirrored bracket), so a caller can emit text in reading order and keep search and copy-paste correct.
function visualItems(line, rtlParagraph) {
  let logical = 0;
  const piece = (text, extra) => ({ text, arabic: false, space: text.trim() === "", logical: (logical += 1) - 1, ...extra });
  const neutralPieces = (text) =>
    [...text].map((ch) => piece(MIRRORED[ch] ?? ch, MIRRORED[ch] ? { actual: ch } : {}));

  const perRun = splitRuns(line).map((run) => {
    if (run.arabic) {
      const words = run.text
        .split(/( +)/)
        .filter((word) => word !== "")
        .map((word) => piece(word, { arabic: true }));
      return words.reverse();
    }
    if (!rtlParagraph || run.digits) return [piece(run.text)];
    const [, lead, core, tail] = run.text.match(EDGE_NEUTRALS);
    const leadPieces = neutralPieces(lead);
    const corePieces = core === "" ? [] : [piece(core)];
    const tailPieces = neutralPieces(tail);
    return [...tailPieces.reverse(), ...corePieces, ...leadPieces.reverse()];
  });
  return (rtlParagraph ? perRun.reverse() : perRun).flat();
}

module.exports = { isArabicScript, isArabicDigit, hasArabic, splitRuns, baseIsRtl, wrapLogical, visualItems, ZERO_WIDTH_JOINERS };
