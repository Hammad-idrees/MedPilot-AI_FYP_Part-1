// What a doctor needs to judge an AI differential: exactly what the model was given, what it was not, and what
// kind of explanation it can offer.
//
// The diagnosis model is an external language model. It returns its reasoning and the findings it says
// support or argue against each diagnosis. It does not expose feature weights, so SHAP-style attribution
// (as used for the local risk models) does not apply. The explanation here is therefore transparency
// about inputs plus the model's own stated evidence, which the doctor must check against the patient.

const COLAB_PATH = "/api/diagnose";

const present = (v) => (Array.isArray(v) ? v.length > 0 : v !== undefined && v !== null && String(v).trim() !== "");

/**
 * @param {object} a
 * @param {string} a.servicePath which model endpoint answered; the Colab service takes a reduced payload
 * @param {{labResults:number, vitalsRecords:number}} a.recorded how much is on record but is not sent
 */
function describeModelInputs({ servicePath, age, gender, weight, chiefComplaint, symptoms, vitals, additionalNotes, chronicDiseases, allergies, recorded, truncated = [] }) {
  const sendsComplaint = servicePath !== COLAB_PATH;

  const sent = [
    { label: "Age", value: age },
    { label: "Sex", value: gender },
    { label: "Symptoms", value: symptoms },
    { label: "Vitals you typed", value: vitals },
    { label: "Chronic conditions", value: chronicDiseases },
    { label: "Allergies", value: allergies },
    { label: "Additional notes", value: additionalNotes },
    ...(sendsComplaint ? [{ label: "Chief complaint", value: chiefComplaint }, { label: "Weight (kg)", value: weight }] : []),
  ];

  const inputsSent = sent.filter((i) => present(i.value)).map((i) => ({ label: i.label, value: Array.isArray(i.value) ? i.value.join(", ") : String(i.value) }));
  const inputsEmpty = sent.filter((i) => !present(i.value)).map((i) => i.label);

  const notSent = [
    "Name, CNIC, phone number, date of birth and record number",
    "Laboratory results, unless you typed them into the additional notes",
    "Imaging, previous visits, prescriptions and the patient's saved medicines",
  ];
  if (!sendsComplaint) notSent.push("Chief complaint (this model service only receives the symptom list)");

  const unusedRecords = [];
  if (recorded?.labResults > 0) unusedRecords.push(`${recorded.labResults} lab result${recorded.labResults === 1 ? "" : "s"} on record`);
  if (recorded?.vitalsRecords > 0) unusedRecords.push(`${recorded.vitalsRecords} vitals record${recorded.vitalsRecords === 1 ? "" : "s"} on record`);

  return {
    method:
      "External language model. It states its own reasoning and the findings for and against each diagnosis. It does not expose feature weights, so numerical attribution (as for the risk scores) is not available.",
    inputsSent,
    inputsEmpty,
    // inputs the service received only in part, because it limits how much text it takes
    truncated,
    notSent,
    recordedButNotSent: unusedRecords,
    limitations: [
      "The confidence figures are the model's own estimate, not a calibrated probability.",
      "Evidence lists are the model's claims about the text it was given. Verify each one against the patient.",
      "The model cannot see anything listed under 'not sent'; a diagnosis that depends on it may be missed.",
    ],
  };
}

module.exports = { describeModelInputs, COLAB_PATH };
