const plural = (n, one, many) => (n === 1 ? one : many);

// Turns the `clinical` block of a verify response into what the receptionist should read. A critical value
// that nobody will be told about must never look like a plain success.
export function describeClinicalOutcome(clinical) {
  if (!clinical) return null;

  const skipped = clinical.skipped || [];
  const alerts = clinical.alerts || { critical: 0, failed: 0, awaitingDoctor: 0 };

  if (clinical.saved === 0) {
    return {
      tone: "info",
      headline:
        "None of these results are tracked in the clinical record yet, so they will not trigger alerts or risk scoring.",
      skipped,
      notes: [],
    };
  }

  const notes = [];
  if (alerts.critical > 0) {
    notes.push(
      `${alerts.critical} critical ${plural(alerts.critical, "value", "values")} raised an alert for the doctor.`,
    );
  }
  if (alerts.failed > 0) {
    notes.push("An alert could not be created for a critical value. Tell the doctor directly.");
  }
  if (alerts.awaitingDoctor > 0) {
    notes.push("This patient has no assigned doctor yet, so the alert will wait until one is assigned.");
  }

  return {
    tone: skipped.length > 0 || alerts.failed > 0 || alerts.awaitingDoctor > 0 ? "warn" : "ok",
    headline: `${clinical.saved} ${plural(clinical.saved, "result", "results")} added to the clinical record.`,
    skipped,
    notes,
  };
}
