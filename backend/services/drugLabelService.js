const logger = require("../utils/logger");
const { AppError, ValidationError } = require("../utils/errors");
const { normalizeDrugName, buildLabelQuery, parseLabelResponse } = require("../utils/openFda");

const ENDPOINT = "https://api.fda.gov/drug/label.json";
const REQUEST_TIMEOUT_MS = 8000;
const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // labels change rarely
const MISS_TTL_MS = 60 * 60 * 1000; // a name with no label is asked again after an hour
const CACHE_MAX_ENTRIES = 300;

const DISCLAIMER =
  "Text from the US FDA-approved drug label (openFDA). It is reference information, not a safety check: it does not take this patient into account, " +
  "US labels can differ from local ones, and a drug with nothing alarming in its label is not thereby safe.";

// Looks up a drug's label for the prescriber. Only the drug name leaves the server (never a patient id, name, allergy or condition).
// Results are cached, and the lookup is bounded by a timeout.
function createDrugLabelService({ fetchImpl = (...args) => fetch(...args), now = Date.now, env = process.env } = {}) {
  const cache = new Map();

  function remember(key, value, ttl) {
    cache.delete(key);
    cache.set(key, { value, expires: now() + ttl });
    while (cache.size > CACHE_MAX_ENTRIES) cache.delete(cache.keys().next().value);
  }

  async function lookup(rawName) {
    const name = normalizeDrugName(rawName);
    if (!name) throw new ValidationError("Enter a drug name of 2 to 60 letters, digits or simple punctuation.");

    const key = name.toLowerCase();
    const hit = cache.get(key);
    if (hit && hit.expires > now()) return { ...hit.value, cached: true };

    const params = new URLSearchParams({ search: buildLabelQuery(name), limit: "1" });
    if (env.OPENFDA_API_KEY) params.set("api_key", env.OPENFDA_API_KEY);

    let response;
    try {
      response = await fetchImpl(`${ENDPOINT}?${params}`, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
    } catch (error) {
      if (error?.name === "TimeoutError" || error?.name === "AbortError") throw new AppError("The FDA label service took too long to answer.", 504);
      logger.warn("drug label: openFDA unreachable", { message: error?.message });
      throw new AppError("The FDA label service could not be reached from the server.", 502);
    }

    let value;
    if (response.status === 404) {
      // openFDA answers 404 when the search matches nothing
      value = parseLabelResponse({ results: [] }, name);
    } else if (response.status === 429) {
      throw new AppError("The FDA label service is busy right now. Try again in a minute.", 503);
    } else if (!response.ok) {
      logger.warn("drug label: openFDA error", { status: response.status });
      throw new AppError("The FDA label service returned an error.", 502);
    } else {
      let body;
      try {
        body = await response.json();
      } catch {
        throw new AppError("The FDA label service returned an unreadable answer.", 502);
      }
      value = parseLabelResponse(body, name);
    }

    const result = { ...value, source: "openFDA drug label", disclaimer: DISCLAIMER, cached: false };
    remember(key, result, value.found ? CACHE_TTL_MS : MISS_TTL_MS);
    return result;
  }

  return { lookup, cacheSize: () => cache.size };
}

module.exports = { createDrugLabelService, ...createDrugLabelService(), DISCLAIMER };
