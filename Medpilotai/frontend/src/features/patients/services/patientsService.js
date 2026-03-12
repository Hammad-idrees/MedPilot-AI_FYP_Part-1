import { httpRequest } from "../../../services/httpClient";

export async function createPatient(token, payload) {
  return await httpRequest("/patients", {
    method: "POST",
    token,
    body: payload,
  });
}

export async function assignPatient(token, patientId, doctorId) {
  return await httpRequest(`/patients/${patientId}/assign`, {
    method: "PUT",
    token,
    body: { doctorId },
  });
}

export async function deletePatient(token, patientId) {
  return await httpRequest(`/patients/${patientId}`, {
    method: "DELETE",
    token,
  });
}

