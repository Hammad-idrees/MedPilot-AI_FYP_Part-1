// Reads the text of an uncompressed pdfkit document back as Unicode, in the order it is drawn on the line, including text
// in embedded TrueType fonts (where the file holds glyph ids, not letters). Each embedded font carries a ToUnicode map
// from glyph id to character, which is what a PDF viewer uses to copy text out.
//
// For right-to-left text "drawn order" is visual order: the first glyph is the leftmost one, so a correctly ordered Arabic
// word reads backwards here. That is exactly what the tests below rely on.
function pdfUnicodeLines(buffer) {
  const source = Buffer.from(buffer).toString("latin1");

  const objects = new Map();
  for (const match of source.matchAll(/(\d+) 0 obj\s*([\s\S]*?)endobj/g)) objects.set(Number(match[1]), match[2]);

  // glyph id -> text, per Type0 font object
  const toUnicode = new Map();
  for (const [id, body] of objects) {
    if (!/\/Subtype \/Type0/.test(body)) continue;
    const cmapRef = /\/ToUnicode (\d+) 0 R/.exec(body);
    if (!cmapRef) continue;
    const cmap = objects.get(Number(cmapRef[1])) || "";
    const map = new Map();
    for (const block of cmap.matchAll(/beginbfchar([\s\S]*?)endbfchar/g)) {
      for (const [, gid, uni] of block[1].matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>/g)) map.set(parseInt(gid, 16), decodeUtf16(uni));
    }
    for (const block of cmap.matchAll(/beginbfrange([\s\S]*?)endbfrange/g)) {
      // pdfkit writes ranges as <first> <last> [<char> <char> ...]; the <first> <last> <start> form is handled too
      for (const [, from, , list] of block[1].matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>\s*\[([^\]]*)\]/g)) {
        [...list.matchAll(/<([0-9a-fA-F]+)>/g)].forEach(([, uni], offset) => map.set(parseInt(from, 16) + offset, decodeUtf16(uni)));
      }
      // the arrays are removed first, or three neighbouring characters inside one would be read as a range
      const withoutArrays = block[1].replace(/\[[^\]]*\]/g, " ");
      for (const [, from, to, uni] of withoutArrays.matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>/g)) {
        for (let g = parseInt(from, 16), cp = parseInt(uni, 16); g <= parseInt(to, 16); g += 1, cp += 1) map.set(g, String.fromCodePoint(cp));
      }
    }
    toUnicode.set(id, map);
  }

  // font resource name (F3) -> Type0 object id, from the page's /Font dictionary
  const fontByName = new Map();
  for (const body of objects.values()) {
    const dictionary = /\/Font <<([\s\S]*?)>>/.exec(body);
    if (!dictionary) continue;
    for (const [, name, ref] of dictionary[1].matchAll(/\/(F\d+) (\d+) 0 R/g)) fontByName.set(name, Number(ref));
  }

  const lines = [];
  let current = null;
  for (const token of source.matchAll(/\/(F\d+) [\d.]+ Tf|\[((?:<[0-9a-fA-F]*>|[-\d.\s])*)\]\s*TJ/g)) {
    if (token[1]) {
      current = fontByName.get(token[1]);
      continue;
    }
    const map = toUnicode.get(current);
    const pieces = [...token[2].matchAll(/<([0-9a-fA-F]*)>/g)].map(([, hex]) => hex);
    if (map) {
      lines.push(pieces.flatMap((hex) => hex.match(/.{4}/g) || []).map((gid) => map.get(parseInt(gid, 16)) ?? "�").join(""));
    } else {
      lines.push(pieces.map((hex) => Buffer.from(hex, "hex").toString("latin1")).join(""));
    }
  }
  return lines;
}

function decodeUtf16(hex) {
  let out = "";
  for (let i = 0; i < hex.length; i += 4) out += String.fromCharCode(parseInt(hex.slice(i, i + 4), 16));
  return out;
}

module.exports = { pdfUnicodeLines };
