import { chromium } from "@playwright/test";
import fs from "node:fs";
const SP = "C:/Users/maazb/AppData/Local/Temp/claude/C--Users-maazb-MedPilot-AI-FYP/0d8695d2-7ef2-478a-810e-56de0031a7b6/scratchpad";
const pw = fs.readFileSync(`${SP}/demo.env`, "utf8").split("=")[1].trim();
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
await page.goto("http://localhost:5173/login");
await page.getByLabel("Email address").fill("doctor@demo.medpilot.local");
await page.getByLabel("Password", { exact: true }).fill(pw);
await page.getByRole("button", { name: "Sign In" }).click();
await page.waitForFunction(() => !document.body.innerText.includes("Welcome back"), null, { timeout: 30000 });
const dump = async (name, limit = 2600) => {
  await page.waitForTimeout(1200);
  const s = (await page.locator("main").first().ariaSnapshot()).replace(/^ *- img.*\n/gm, "");
  fs.writeFileSync(`${SP}/pages/${name}.txt`, s);
  console.log("==", name, s.length);
};
const go = async (p) => { await page.goto(`http://localhost:5173${p}`); await page.waitForLoadState("networkidle"); };

await go("/doctor/calculators");
await page.getByRole("combobox", { name: "Calculator", exact: true }).selectOption({ label: "Body mass index" });
await dump("calc_bmi");
await page.getByRole("combobox", { name: /Start from a patient/ }).selectOption({ label: "Usman Tariq" });
await dump("calc_bmi_patient");

await go("/doctor/guidelines");
await page.getByRole("combobox", { name: "Patient", exact: true }).selectOption({ label: "Usman Tariq" });
await page.getByRole("combobox", { name: "Condition" }).selectOption({ label: "Hypertension" });
await dump("guideline_plan");

await go("/doctor/interview");
await page.getByRole("button", { name: /^Chest pain/ }).click();
await dump("interview_chest");

await go("/doctor/predictive-analytics");
await page.getByRole("button", { name: /Usman Tariq/ }).click();
await dump("risk_selected");

await go("/doctor/medication-safety");
await page.locator("select").first().selectOption({ label: "Usman Tariq — ID #8" });
await dump("medsafety_selected");

await go("/doctor/patient-profile");
await page.getByRole("button", { name: /Usman Tariq/ }).click();
await dump("profile_selected");
await browser.close();
