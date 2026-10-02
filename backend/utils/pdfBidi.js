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
// Spaces and joiners may sit inside an Arabic run; digits and Latin letters may not.
const isGlue = (cp) => cp === 0x20 || cp === 0xa0 || ZERO_WIDTH_JOINERS.has(cp);

const hasArabic = (text) => [...String(text ?? "")].some((ch) => isArabicScript(ch.codePointAt(0)));

// Splits text into runs in reading order: maximal Arabic-script runs (with the spaces and joiners between their
// letters) and everything else. Each Arabic run must be shaped as a unit so its letters join correctly.
function splitRuns(text) {
  const chars = [...String(text ?? "")];
  const runs = [];
  let plain = "";
  let i = 0;
  while (i < chars.length) {
    if (!isArabicScript(chars[i].codePointAt(0))) {
      plain += chars[i];
      i += 1;
      continue;
    }
    let end = i;
    let k = i;
    while (k < chars.length) {
      const cp = chars[k].codePointAt(0);
      if (isArabicScript(cp)) {
        k += 1;
        end = k;
      } else if (isGlue(cp)) {
        k += 1;
      } else break;
    }
    if (plain) runs.push({ text: plain, arabic: false });
    plain = "";
    runs.push({ text: chars.slice(i, end).join(""), arabic: true });
    i = end;
  }
  if (plain) runs.push({ text: plain, arabic: false });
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

// One wrapped line as the pieces to draw from left to right. Within an Arabic run the words are drawn in reverse order
// (each word is still shaped as one piece); in a right-to-left paragraph the runs themselves are reversed too, while
// Latin text keeps its own reading order.
function visualItems(line, rtlParagraph) {
  const perRun = splitRuns(line).map((run) => {
    if (!run.arabic) return [{ text: run.text, arabic: false, space: run.text.trim() === "" }];
    return run.text
      .split(/( +)/)
      .filter((piece) => piece !== "")
      .reverse()
      .map((piece) => ({ text: piece, arabic: true, space: piece.trim() === "" }));
  });
  return (rtlParagraph ? perRun.reverse() : perRun).flat();
}

module.exports = { isArabicScript, hasArabic, splitRuns, baseIsRtl, wrapLogical, visualItems, ZERO_WIDTH_JOINERS };
