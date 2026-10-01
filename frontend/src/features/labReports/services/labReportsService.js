import { httpRequest } from "../../../services/httpClient";

export function extractLabReport(token, { file, patientId }) {
  const form = new FormData();
  form.append("file", file);
  form.append("patientId", String(patientId));
  return httpRequest("/lab-reports/extract", { method: "POST", token, body: form });
}

export const verifyLabReport = (token, reportId, payload) =>
  httpRequest(`/lab-reports/${reportId}`, { method: "PUT", token, body: payload });

export const deleteLabReport = (token, reportId) =>
  httpRequest(`/lab-reports/${reportId}`, { method: "DELETE", token });
