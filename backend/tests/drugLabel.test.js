const { normalizeDrugName, buildLabelQuery, parseLabelResponse, MAX_SECTION_CHARS } = require("../utils/openFda");
const { createDrugLabelService } = require("../services/drugLabelService");

const SET_ID = "0a1b2c3d-1111-2222-3333-444455556666";
const label = (over = {}) => ({
  effective_time: "20240315",
  boxed_warning: ["WARNING: serious thing"],
  contraindications: ["Hypersensitivity to ivermectin."],
  drug_interactions: ["Warfarin: monitor INR.", "Other text."],
  warnings: ["Take with water."],
  openfda: { generic_name: ["IVERMECTIN"], brand_name: ["STROMECTOL"], spl_set_id: [SET_ID] },
  ...over,
});
const answer = (results) => ({ results });
const ok = (body) => ({ ok: true, status: 200, json: async () => body });

describe("normalizeDrugName", () => {
  test.each([
    ["Ivermectin", "Ivermectin"],
    ["  co-amoxiclav   625 mg ", "co-amoxiclav 625 mg"],
    ["Mefenamic acid", "Mefenamic acid"],
    ["Paracetamol/Codeine", "Paracetamol/Codeine"],
  ])("accepts %j", (input, expected) => expect(normalizeDrugName(input)).toBe(expected));

  test.each([[""], ["a"], ["x".repeat(61)], [null], [undefined], ['drug" OR 1=1'], ["a;b"], ["<script>"], ["drug\nname\u0000"], ["\\"], ["*"], ["name&api_key=x"]])(
    "refuses %j",
    (input) => expect(normalizeDrugName(input)).toBeNull(),
  );

  test("a query is a quoted phrase, so the name cannot add search terms", () => {
    expect(buildLabelQuery("ivermectin")).toBe('openfda.generic_name:"ivermectin" OR openfda.brand_name:"ivermectin" OR openfda.substance_name:"ivermectin"');
    expect(buildLabelQuery('a"b\\c')).not.toMatch(/a"b|\\/);
  });
});

describe("parseLabelResponse", () => {
  test("keeps the sections a prescriber needs, in order, with names, date and a DailyMed link", () => {
    const result = parseLabelResponse(answer([label()]), "ivermectin");
    expect(result.found).toBe(true);
    expect(result.sections.map((s) => s.key)).toEqual(["boxed_warning", "contraindications", "drug_interactions", "warnings_and_cautions"]);
    expect(result.sections[2].text).toBe("Warfarin: monitor INR. Other text.");
    expect(result.genericNames).toEqual(["IVERMECTIN"]);
    expect(result.brandNames).toEqual(["STROMECTOL"]);
    expect(result.effectiveDate).toBe("2024-03-15");
    expect(result.url).toBe(`https://dailymed.nlm.nih.gov/dailymed/lookup.cfm?setid=${SET_ID}`);
  });

  test("no results means not found, not an empty label", () => {
    expect(parseLabelResponse(answer([]), "x")).toEqual({ drug: "x", found: false, sections: [] });
    expect(parseLabelResponse({}, "x").found).toBe(false);
    expect(parseLabelResponse(null, "x").found).toBe(false);
    expect(parseLabelResponse({ results: ["not an object", null] }, "x").found).toBe(false);
  });

  test("long sections are cut, whitespace collapsed and control characters dropped", () => {
    const result = parseLabelResponse(answer([label({ drug_interactions: [`a\u0000\n\n  b ${"x".repeat(5000)}`] })]), "x");
    const text = result.sections.find((s) => s.key === "drug_interactions").text;
    expect(text.length).toBe(MAX_SECTION_CHARS);
    expect(text.startsWith("a b xxx")).toBe(true);
    expect(text.endsWith("…")).toBe(true);
  });

  test("the warnings section is found under any of the names the label uses", () => {
    const viaCautions = parseLabelResponse(answer([label({ warnings: undefined, warnings_and_cautions: ["Caution A"] })]), "x");
    expect(viaCautions.sections.find((s) => s.key === "warnings_and_cautions").text).toBe("Caution A");
    const viaPrecautions = parseLabelResponse(answer([label({ warnings: undefined, warnings_and_precautions: ["Caution B"] })]), "x");
    expect(viaPrecautions.sections.find((s) => s.key === "warnings_and_cautions").text).toBe("Caution B");
  });

  test("sections that are missing, empty or the wrong type are left out rather than shown blank", () => {
    const result = parseLabelResponse(answer([label({ boxed_warning: undefined, contraindications: [""], drug_interactions: [42, {}], warnings: "plain string" })]), "x");
    expect(result.sections.map((s) => s.key)).toEqual(["warnings_and_cautions"]);
  });

  test("a link is only made from a real set id", () => {
    expect(parseLabelResponse(answer([label({ openfda: { spl_set_id: ["javascript:alert(1)"] } })]), "x").url).toBeNull();
    expect(parseLabelResponse(answer([label({ openfda: { spl_set_id: ["../../etc"] } })]), "x").url).toBeNull();
    expect(parseLabelResponse(answer([label({ openfda: {} })]), "x").url).toBeNull();
  });

  test("odd metadata cannot break the shape", () => {
    const result = parseLabelResponse(answer([label({ effective_time: "soon", openfda: { generic_name: "not a list", brand_name: [1, "ok"] } })]), "x");
    expect(result.effectiveDate).toBeNull();
    expect(result.genericNames).toEqual([]);
    expect(result.brandNames).toEqual(["ok"]);
  });
});

describe("drug label service", () => {
  const make = (fetchImpl, extra = {}) => createDrugLabelService({ fetchImpl, now: extra.now || Date.now, env: extra.env || {} });

  test("asks openFDA for the name and nothing else, and returns the label with a disclaimer", async () => {
    const fetchImpl = jest.fn(async () => ok(answer([label()])));
    const result = await make(fetchImpl).lookup("Ivermectin");
    const [url] = fetchImpl.mock.calls[0];
    const parsed = new URL(url);
    expect(parsed.origin + parsed.pathname).toBe("https://api.fda.gov/drug/label.json");
    expect([...parsed.searchParams.keys()].sort()).toEqual(["limit", "search"]);
    expect(parsed.searchParams.get("search")).toContain('"Ivermectin"');
    expect(result).toMatchObject({ found: true, drug: "Ivermectin", source: "openFDA drug label", cached: false });
    expect(result.disclaimer).toMatch(/not a safety check/);
  });

  test("an API key, when configured, is sent as a parameter", async () => {
    const fetchImpl = jest.fn(async () => ok(answer([])));
    await make(fetchImpl, { env: { OPENFDA_API_KEY: "k-1" } }).lookup("Ivermectin");
    expect(new URL(fetchImpl.mock.calls[0][0]).searchParams.get("api_key")).toBe("k-1");
  });

  test("a name with no label is a clean 'not found', which openFDA reports as a 404", async () => {
    const fetchImpl = jest.fn(async () => ({ ok: false, status: 404, json: async () => ({ error: { code: "NOT_FOUND" } }) }));
    const result = await make(fetchImpl).lookup("Zzzfakedrugol");
    expect(result).toMatchObject({ found: false, sections: [] });
  });

  test("repeat lookups come from the cache for a day, and misses for an hour", async () => {
    let clock = 1_000_000;
    const fetchImpl = jest.fn(async () => ok(answer([label()])));
    const service = make(fetchImpl, { now: () => clock });
    await service.lookup("Ivermectin");
    clock += 60 * 60 * 1000;
    expect((await service.lookup("ivermectin")).cached).toBe(true);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    clock += 24 * 60 * 60 * 1000;
    await service.lookup("Ivermectin");
    expect(fetchImpl).toHaveBeenCalledTimes(2);

    const miss = jest.fn(async () => ({ ok: false, status: 404, json: async () => ({}) }));
    const missing = make(miss, { now: () => clock });
    await missing.lookup("Nosuchdrug");
    clock += 30 * 60 * 1000;
    await missing.lookup("Nosuchdrug");
    expect(miss).toHaveBeenCalledTimes(1);
    clock += 31 * 60 * 1000;
    await missing.lookup("Nosuchdrug");
    expect(miss).toHaveBeenCalledTimes(2);
  });

  test("a bad name is refused before anything is sent", async () => {
    const fetchImpl = jest.fn();
    await expect(make(fetchImpl).lookup('x" OR 1=1')).rejects.toMatchObject({ statusCode: 400 });
    await expect(make(fetchImpl).lookup("")).rejects.toMatchObject({ statusCode: 400 });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  test.each([
    ["a timeout", () => Promise.reject(Object.assign(new Error("t"), { name: "TimeoutError" })), 504, /too long/],
    ["a network failure", () => Promise.reject(new TypeError("fetch failed")), 502, /could not be reached/],
    ["rate limiting", () => Promise.resolve({ ok: false, status: 429, json: async () => ({}) }), 503, /busy/],
    ["a server error", () => Promise.resolve({ ok: false, status: 500, json: async () => ({}) }), 502, /returned an error/],
    ["an unreadable answer", () => Promise.resolve({ ok: true, status: 200, json: async () => { throw new SyntaxError("x"); } }), 502, /unreadable/],
  ])("%s becomes a clear error that does not expose internals", async (_label, impl, status, message) => {
    const error = await make(jest.fn(impl)).lookup("Ivermectin").catch((e) => e);
    expect(error.statusCode).toBe(status);
    expect(error.message).toMatch(message);
    expect(error.message).not.toMatch(/fetch failed|TypeError|api\.fda\.gov/);
  });

  test("failures are not cached", async () => {
    const fetchImpl = jest.fn().mockRejectedValueOnce(new TypeError("down")).mockResolvedValueOnce(ok(answer([label()])));
    const service = make(fetchImpl);
    await expect(service.lookup("Ivermectin")).rejects.toBeTruthy();
    expect((await service.lookup("Ivermectin")).found).toBe(true);
  });

  test("the cache is bounded", async () => {
    const service = make(jest.fn(async () => ok(answer([]))));
    for (let i = 0; i < 320; i += 1) await service.lookup(`Drug${i}x`);
    expect(service.cacheSize()).toBeLessThanOrEqual(300);
  });
});
