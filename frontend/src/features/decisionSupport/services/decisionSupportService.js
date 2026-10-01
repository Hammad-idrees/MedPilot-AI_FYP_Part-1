import { httpRequest } from "../../../services/httpClient";

const get = (path, token) => httpRequest(`/decision-support${path}`, { method: "GET", token });
const post = (path, token, body) => httpRequest(`/decision-support${path}`, { method: "POST", token, body });

export const listCalculators = (token) => get("/calculators", token);
export const runCalculator = (token, id, inputs) => post(`/calculators/${encodeURIComponent(id)}`, token, { inputs });
export const getCalculatorInputs = (token, patientId) => get(`/patients/${encodeURIComponent(patientId)}/calculator-inputs`, token);

export const listGuidelines = (token) => get("/guidelines", token);
export const getTreatmentPlan = (token, patientId, selection) => post(`/patients/${encodeURIComponent(patientId)}/treatment-plan`, token, selection);

export const getLabInterpretation = (token, patientId) => get(`/patients/${encodeURIComponent(patientId)}/lab-interpretation`, token);
