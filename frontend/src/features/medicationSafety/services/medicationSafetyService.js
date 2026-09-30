import { httpDownload, httpRequest } from "../../../services/httpClient";

export async function getPatientMedications(token, patientId) {
  return await httpRequest(`/medication-safety/patients/${patientId}/medications`, {
    method: "GET",
    token,
  });
}

export async function runSafetyCheck(token, payload) {
  return await httpRequest("/medication-safety/check", {
    method: "POST",
    token,
    body: payload,
  });
}

export const downloadPrescriptionPdf = (token, prescriptionId) =>
  httpDownload(`/medication-safety/prescriptions/${prescriptionId}/pdf`, { token });
