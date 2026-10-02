const { test, expect } = require("./fixtures");

async function startPrescription(page, patientLabel, drug, dose) {
  await page.goto("/doctor/medication-safety");
  await page.locator("select").first().selectOption({ label: patientLabel });
  await page.getByPlaceholder("Type drug name or disease…").fill(drug);
  await page.getByPlaceholder("e.g. 500mg").fill(dose);
  await page.getByRole("button", { name: "Add to Prescription" }).click();
}

const tokenOf = (page) => page.evaluate(() => localStorage.getItem("medpilot.token"));

test.describe("medication safety", () => {
  test("a drug the patient is allergic to is a critical flag, and nothing proceeds until a reason is written", async ({ as }) => {
    const page = await as("doctor");
    await startPrescription(page, "Mariam Aslam — ID #9", "Amoxicillin", "500mg");
    await page.getByRole("button", { name: "Run Safety Check" }).click();

    await expect(page.getByText("1 Critical Flag — Review Required")).toBeVisible();
    await expect(page.getByText(/known allergy to penicillin - amoxicillin belongs to the same class/)).toBeVisible();
    const proceed = page.getByRole("button", { name: "Acknowledge all critical flags to continue" });
    await expect(proceed).toBeDisabled();

    await page.getByRole("button", { name: "Override" }).click();
    const reason = page.getByRole("textbox", { name: /State clinical reason/ });
    const confirm = page.getByRole("button", { name: "Confirm" });
    await expect(confirm).toBeDisabled();
    await reason.fill("abc");
    await expect(confirm).toBeDisabled(); // under five characters
    await reason.fill("Tolerated amoxicillin before, allergy label doubtful");
    await expect(confirm).toBeEnabled();
    await confirm.click();

    await expect(page.getByText("Acknowledged", { exact: true })).toBeVisible();
    await expect(page.getByText(/Reason: Tolerated amoxicillin before/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Continue to Dosage Review" })).toBeEnabled();
  });

  test("the whole path: override, dosage review, approval, a saved prescription and a downloadable PDF", async ({ as }) => {
    const page = await as("doctor");
    await startPrescription(page, "Mariam Aslam — ID #9", "Amoxicillin", "500mg");
    await page.getByRole("button", { name: "Run Safety Check" }).click();
    await page.getByRole("button", { name: "Override" }).click();
    await page.getByRole("textbox", { name: /State clinical reason/ }).fill("Tolerated amoxicillin before, allergy label doubtful");
    await page.getByRole("button", { name: "Confirm" }).click();
    await page.getByRole("button", { name: "Continue to Dosage Review" }).click();

    await expect(page.getByText("Recommended Range", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Generate Prescription" }).click();

    await expect(page.getByText("Medical Prescription")).toBeVisible();
    await expect(page.getByRole("row", { name: /Amoxicillin 500mg Oral Once daily 7 days/ })).toBeVisible();
    const save = page.getByRole("button", { name: "Save to Patient Record" });
    await expect(save).toBeDisabled(); // not before the doctor confirms
    await page.getByRole("checkbox", { name: /I, Dr\. Sara Ahmed, confirm/ }).check();
    await page.getByRole("checkbox", { name: /complies with local drug formulary/ }).check();
    await expect(save).toBeEnabled();
    await save.click();
    await expect(page.getByText(/saved/i).first()).toBeVisible({ timeout: 20_000 });

    const download = page.waitForEvent("download", { timeout: 30_000 });
    await page.getByRole("button", { name: "Export PDF" }).click();
    const file = await download;
    const stream = await file.createReadStream();
    const chunks = [];
    for await (const chunk of stream) chunks.push(chunk);
    const bytes = Buffer.concat(chunks);
    expect(bytes.subarray(0, 5).toString()).toBe("%PDF-");
    expect(bytes.length).toBeGreaterThan(1500);
  });

  test("warfarin together with an anti-inflammatory is flagged as a drug interaction", async ({ as }) => {
    const page = await as("doctor");
    await startPrescription(page, "Bilal Ahmed — ID #6", "Ibuprofen", "400mg");
    await page.getByRole("button", { name: "Run Safety Check" }).click();
    const interactions = page.getByRole("heading", { name: /Drug–Drug Interactions/ });
    await expect(interactions).toBeVisible();
    await expect(page.getByText(/warfarin/i).first()).toBeVisible();
    await expect(page.getByText(/0 flags/).first()).toBeVisible(); // another section is clean
    await expect(page.getByText("No drug–drug interactions detected")).toHaveCount(0);
  });

  test("a drug the knowledge base does not know raises no flag, and the page does not call that safe", async ({ as }) => {
    const page = await as("doctor");
    await startPrescription(page, "Usman Tariq — ID #8", "Zzzfakedrugol", "10mg");
    await page.getByRole("button", { name: "Run Safety Check" }).click();
    await expect(page.getByRole("heading", { name: /Drug–Drug Interactions/ })).toBeVisible();
    // no flags, but also no green all-clear: the drug was never looked at
    await expect(page.getByText("Not Fully Checked")).toBeVisible();
    await expect(page.getByTestId("unrecognised-drugs")).toContainText("zzzfakedrugol");
    await expect(page.getByText("No Safety Issues Found")).toHaveCount(0);
    await expect(page.getByText(/appears safe/)).toHaveCount(0);
  });

  test("the server refuses to save a prescription with an unacknowledged critical flag, whatever the browser does", async ({ as }) => {
    const page = await as("doctor");
    await page.goto("/doctor/medication-safety");
    const token = await tokenOf(page);
    expect(token).toBeTruthy();
    const headers = { Authorization: `Bearer ${token}` };

    const mine = await page.request.get("/api/patients/my", { headers });
    const patients = (await mine.json()).patients ?? (await mine.json());
    const list = Array.isArray(patients) ? patients : Object.values(patients).find(Array.isArray);
    const mariam = list.find((p) => p.fullName === "Mariam Aslam");
    expect(mariam, "Mariam Aslam is in the demo data").toBeTruthy();

    const drug = { drugName: "Amoxicillin", dose: "500mg", route: "Oral", frequency: "Once daily", duration: "7 days" };
    const refused = await page.request.post("/api/patient-records/prescription", { headers, data: { patientId: mariam.id, drugs: [drug] } });
    expect(refused.status()).toBeGreaterThanOrEqual(400);
    expect(refused.status()).toBeLessThan(500);

    const tooShort = await page.request.post("/api/patient-records/prescription", {
      headers,
      data: { patientId: mariam.id, drugs: [drug], overrides: [{ reason: "x" }] },
    });
    expect(tooShort.status()).toBeGreaterThanOrEqual(400);
    expect(tooShort.status()).toBeLessThan(500);
  });
});
