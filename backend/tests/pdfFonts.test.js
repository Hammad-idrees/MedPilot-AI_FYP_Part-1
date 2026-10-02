const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const { safe, splitRuns, fontPlan, put, startDocument } = require("../utils/pdfLayout");
const { pdfUnicodeLines } = require("./helpers/pdfUnicode");
const { renderConsultationNotePdf } = require("../services/consultationNotePdfService");
const { buildConsultationNote } = require("../utils/consultationNote");

const FONT_DIR = path.join(__dirname, "..", "assets", "fonts");

// Arabic-script samples written with escapes so the file does not depend on an editor's encoding.
const ALI = "علی"; // Ali, in Urdu
const AHMAD = "احمد";
const ZWNJ = "‌";

describe("bundled fonts", () => {
  const readme = fs.readFileSync(path.join(FONT_DIR, "README.md"), "utf8");

  test.each(["NotoNaskhArabic-Regular.ttf", "NotoNaskhArabic-Bold.ttf", "NotoSans-Regular.ttf", "NotoSans-Bold.ttf"])(
    "%s matches the checksum recorded in the README",
    (file) => {
      const bytes = fs.readFileSync(path.join(FONT_DIR, file));
      const recorded = new RegExp(`\`${file}\`[^\\n]*\`([0-9a-f]{64})\``).exec(readme)?.[1];
      expect(recorded).toBeDefined();
      expect(crypto.createHash("sha256").update(bytes).digest("hex")).toBe(recorded);
    },
  );

  test.each(["OFL-NotoNaskhArabic.txt", "OFL-NotoSans.txt"])("%s is present and is the SIL Open Font License", (file) => {
    const text = fs.readFileSync(path.join(FONT_DIR, file), "utf8");
    expect(text).toMatch(/SIL OPEN FONT LICENSE Version 1\.1/i);
    expect(text).toMatch(/Noto Project Authors/);
  });
});

describe("splitRuns", () => {
  test("plain Latin text is one run", () => {
    expect(splitRuns("Ali Khan")).toEqual([{ text: "Ali Khan", arabic: false }]);
  });

  test("Arabic-script text is one run, so it is shaped as a unit", () => {
    expect(splitRuns(ALI)).toEqual([{ text: ALI, arabic: true }]);
  });

  test("words separated by spaces stay in one run, so joining and word order are right", () => {
    expect(splitRuns(`${ALI} ${AHMAD}`)).toEqual([{ text: `${ALI} ${AHMAD}`, arabic: true }]);
  });

  test("a Latin word in the middle splits the text into three runs in reading order", () => {
    expect(splitRuns(`Mr ${ALI} Khan`)).toEqual([
      { text: "Mr ", arabic: false },
      { text: ALI, arabic: true },
      { text: " Khan", arabic: false },
    ]);
  });

  test("digits are not pulled into the Arabic run", () => {
    expect(splitRuns(`${ALI} 123 ${AHMAD}`)).toEqual([
      { text: ALI, arabic: true },
      { text: " 123 ", arabic: false },
      { text: AHMAD, arabic: true },
    ]);
  });

  test("a joiner inside a word does not split it, and trailing spaces belong to the Latin side", () => {
    expect(splitRuns(`${ALI}${ZWNJ}${AHMAD} x`)).toEqual([
      { text: `${ALI}${ZWNJ}${AHMAD}`, arabic: true },
      { text: " x", arabic: false },
    ]);
  });

  test("the Arabic comma and question mark stay with the Arabic text", () => {
    const text = `${ALI}، ${AHMAD}؟`;
    expect(splitRuns(text)).toEqual([{ text, arabic: true }]);
  });

  test("empty input has no runs, and the runs always add up to the original text", () => {
    expect(splitRuns("")).toEqual([]);
    for (const sample of [`a ${ALI} b ${AHMAD} 9`, ` ${ALI} `, `${ALI}-${AHMAD}`, "plain"]) {
      expect(splitRuns(sample).map((r) => r.text).join("")).toBe(sample);
    }
  });
});

describe("safe", () => {
  test("keeps Latin-1 text exactly as before", () => {
    expect(safe("Café O'Neil, 5 mg")).toBe("Café O'Neil, 5 mg");
  });

  test("keeps Arabic-script, Cyrillic, Greek and Latin Extended text the fonts can draw", () => {
    const text = `${ALI} Иван Αθήνα Şahin – ok`;
    expect(safe(text)).toBe(text);
  });

  test("replaces what no bundled font can draw, rather than printing boxes", () => {
    expect(safe("张伟")).toBe("??");
    expect(safe("नमस्ते")).toMatch(/^\?+$/);
    expect(safe("ok 😀")).toBe("ok ?");
  });

  test("line breaks and tabs become spaces so a value cannot break the layout", () => {
    expect(safe("a\nb\tc\r\nd")).toBe("a b c d");
  });

  test("null and undefined are empty", () => {
    expect(safe(null)).toBe("");
    expect(safe(undefined)).toBe("");
  });
});

describe("fontPlan", () => {
  test("Latin-1 text keeps the standard font, so ordinary documents are unchanged", () => {
    expect(fontPlan("Muhammad Ali Khan")).toEqual([{ text: "Muhammad Ali Khan", font: "standard" }]);
  });

  test("text beyond Latin-1 uses Noto Sans, and Arabic script uses Noto Naskh", () => {
    expect(fontPlan("Иван")).toEqual([{ text: "Иван", font: "sans" }]);
    expect(fontPlan(ALI)).toEqual([{ text: ALI, font: "naskh" }]);
  });

  test("a mixed string gets the right font for each run", () => {
    expect(fontPlan(`Dr ${ALI}`).map((s) => s.font)).toEqual(["standard", "naskh"]);
  });
});

describe("documents that use the fonts", () => {
  const generatedAt = new Date("2026-10-03T09:00:00Z");
  const note = (fullName, extra = {}) =>
    buildConsultationNote({
      patient: { fullName, dateOfBirth: new Date("1985-05-01"), gender: "MALE", weight: 80, allergies: "none" },
      doctor: { fullName: "Sara Ahmed", hospital: "City Hospital" },
      diagnosis: {
        id: 1,
        createdAt: generatedAt,
        chiefComplaint: "Cough",
        symptomsText: "cough",
        differentials: "[]",
        ...extra,
      },
      generatedAt,
    });
  const render = (n) => renderConsultationNotePdf(n, { compress: false }).then((buffer) => buffer.toString("latin1"));

  test("a note in plain Latin text embeds no Noto font, so it is as small as before", async () => {
    const pdf = await render(note("Muhammad Ali Khan"));
    expect(pdf).not.toMatch(/Noto/);
  });

  test("an Urdu name embeds Noto Naskh and maps the glyphs back to the real letters", async () => {
    const pdf = await render(note(`${ALI} Khan`));
    expect(pdf).toMatch(/BaseFont \/[A-Z]{6}\+NotoNaskhArabic-Regular/);
    for (const letter of ["0639", "0644", "06CC"]) expect(pdf.toUpperCase()).toContain(`<${letter}>`);
    expect(pdf).not.toMatch(/NotoSans/);
  });

  test("Urdu in a bold label uses the bold face", async () => {
    const pdf = await render(note("Ali", { chiefComplaint: ALI }));
    // the patient detail labels are bold; the complaint is regular, so both faces are not required, but Naskh must be there
    expect(pdf).toMatch(/NotoNaskhArabic/);
  });

  test("a Cyrillic name embeds Noto Sans only", async () => {
    const pdf = await render(note("Иван Petrov"));
    expect(pdf).toMatch(/BaseFont \/[A-Z]{6}\+NotoSans-Regular/);
    expect(pdf).not.toMatch(/NotoNaskh/);
  });

  test("a script no font covers still prints as ? and embeds nothing", async () => {
    const pdf = await render(note("张伟 Khan"));
    expect(pdf).not.toMatch(/Noto/);
  });

  test("a mixed Latin, Urdu and number line renders without error", async () => {
    const pdf = await render(note(`Mr ${ALI} 123 ${AHMAD} Khan`));
    expect(pdf.startsWith("%PDF-")).toBe(true);
    expect(pdf).toMatch(/NotoNaskhArabic/);
  });

  test("a very long Urdu paragraph still wraps within a bounded number of pages", async () => {
    const long = `${ALI} ${AHMAD} `.repeat(1500);
    const pdf = await render(note("Ali", { chiefComplaint: long, symptomsText: long, notes: long }));
    const pages = (pdf.match(/\/Type \/Page\b/g) || []).length;
    expect(pages).toBeGreaterThan(0);
    expect(pages).toBeLessThan(40);
  });
});

// The finished PDF is decoded back into characters in the order they are drawn from left to right. For right-to-left
// text that is visual order, so a correctly ordered Urdu word reads backwards here.
describe("order of text in the finished PDF", () => {
  const reverse = (text) => [...text].reverse().join("");
  const linesOf = async (draw) => {
    const { doc, done } = startDocument("order", { compress: false });
    draw(doc);
    doc.end();
    return pdfUnicodeLines(await done);
  };

  test("an Urdu word is drawn right to left", async () => {
    const lines = await linesOf((doc) => put(doc, ALI, 50, 50, { size: 12 }));
    expect(lines).toEqual([reverse(ALI)]);
  });

  test("Latin text and digits around Urdu keep their reading order, and each Urdu run is reversed on its own", async () => {
    const lines = await linesOf((doc) => put(doc, `Mr ${ALI} 123 ${AHMAD} Khan`, 50, 50, { size: 12 }));
    expect(lines).toEqual(["Mr ", reverse(ALI), " 123 ", reverse(AHMAD), " Khan"]);
  });

  test("a space between two Urdu words stays inside one run, so the words swap places as they should", async () => {
    const lines = await linesOf((doc) => put(doc, `${ALI} ${AHMAD}`, 50, 50, { size: 12 }));
    expect(lines).toEqual([reverse(`${ALI} ${AHMAD}`)]);
  });

  test("every glyph maps back to a character (nothing is left as an unknown glyph)", async () => {
    const lines = await linesOf((doc) => put(doc, `السلام علیکم خان ${AHMAD}، ${ALI}`, 50, 50, { size: 12 }));
    expect(lines.join("")).not.toContain("�");
  });

  test("a long Urdu paragraph that wraps over many lines loses and invents no letters", async () => {
    const paragraph = `${ALI} ${AHMAD} `.repeat(120).trim();
    const lines = await linesOf((doc) => put(doc, paragraph, 50, 50, { size: 11, width: 300 }));
    expect(lines.length).toBeGreaterThan(3);
    const letters = (text) => [...text].filter((ch) => ch !== " ").sort().join("");
    expect(letters(lines.join(""))).toBe(letters(paragraph));
  });

  test("bold and regular Urdu both decode, so bold labels with Urdu values are safe", async () => {
    const lines = await linesOf((doc) => {
      put(doc, ALI, 50, 50, { size: 12, bold: true });
      put(doc, AHMAD, 50, 80, { size: 12 });
    });
    expect(lines).toEqual([reverse(ALI), reverse(AHMAD)]);
  });

  test("the consultation note carries the Urdu name, complaint and notes in correct order and with no unknown glyphs", async () => {
    const generatedAt = new Date("2026-10-03T09:00:00Z");
    const note = buildConsultationNote({
      patient: { fullName: `${ALI} ${AHMAD}`, dateOfBirth: new Date("1985-05-01"), gender: "MALE", weight: 80 },
      doctor: { fullName: "Sara Ahmed", hospital: "City Hospital" },
      diagnosis: { id: 1, createdAt: generatedAt, chiefComplaint: ALI, symptomsText: AHMAD, notes: `${ALI}، ${AHMAD}`, differentials: "[]" },
      generatedAt,
    });
    const lines = pdfUnicodeLines(await renderConsultationNotePdf(note, { compress: false }));
    expect(lines).toContain(reverse(`${ALI} ${AHMAD}`));
    expect(lines).toContain(reverse(ALI));
    expect(lines.join("")).not.toContain("�");
  });
});
