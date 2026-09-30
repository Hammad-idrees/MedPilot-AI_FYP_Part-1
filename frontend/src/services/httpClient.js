const DEFAULT_BASE_URL = "http://localhost:5000/api";

function getBaseUrl() {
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

  const res = await fetch(url, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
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

export async function httpDownload(path, { token } = {}) {
  const url = `${getBaseUrl()}${path.startsWith("/") ? path : `/${path}`}`;
  const res = await fetch(url, { headers: token ? { Authorization: `Bearer ${token}` } : {} });

  if (!res.ok) {
    const data = await parseJsonSafe(res);
    const message = (data && typeof data === "object" && data.message) || `Download failed (${res.status})`;
    throw new HttpError(message, res.status, data);
  }
  return res.blob();
}
