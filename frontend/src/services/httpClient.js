const DEFAULT_BASE_URL = "http://localhost:5000/api";

export function getBaseUrl() {
  return import.meta?.env?.VITE_API_BASE_URL || DEFAULT_BASE_URL;
}

async function parseJsonSafe(response) {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

export class HttpError extends Error {
  constructor(message, status, data) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

export async function httpRequest(path, { method = "GET", body, token } = {}) {
  const url = `${getBaseUrl()}${path.startsWith("/") ? path : `/${path}`}`;
  // FormData must go through untouched so fetch can set the multipart boundary itself.
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;

  const res = await fetch(url, {
    method,
    headers: {
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: isFormData ? body : body ? JSON.stringify(body) : undefined,
  });

  const data = await parseJsonSafe(res);

  if (!res.ok) {
    const message =
      (data && typeof data === "object" && data.message) ||
      `Request failed (${res.status})`;
    throw new HttpError(message, res.status, data);
  }

  return data;
}

