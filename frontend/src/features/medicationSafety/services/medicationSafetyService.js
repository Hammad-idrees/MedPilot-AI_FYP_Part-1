import { httpDownload, httpRequest } from "../../../services/httpClient";

export async function runSafetyCheck(token, payload) {
  return await httpRequest("/medication-safety/check", {
    method: "POST",
    token,
    body: payload,
  });
}

export const downloadPrescriptionPdf = (token, prescriptionId) =>
  httpDownload(`/medication-safety/prescriptions/${prescriptionId}/pdf`, { token });

export const getDrugLabel = (token, drug) =>
  httpRequest(`/medication-safety/label?drug=${encodeURIComponent(drug)}`, { method: "GET", token });
