// Signs in once per role through the real login page and saves each session, so tests start already signed in.
const { chromium } = require("@playwright/test");
const fs = require("node:fs");
const path = require("node:path");
const { ROLES, credentialsFor } = require("./tests/roles");

module.exports = async (config) => {
  const baseURL = config.projects[0].use.baseURL || "http://localhost:5173";
  fs.mkdirSync(path.join(__dirname, ".auth"), { recursive: true });
  const browser = await chromium.launch();
  const landing = {};
  try {
    for (const role of Object.keys(ROLES)) {
      const { email, password } = credentialsFor(role);
      const page = await browser.newPage();
      await page.goto(`${baseURL}/login`);
      await page.getByLabel("Email address").fill(email);
      await page.getByLabel("Password", { exact: true }).fill(password);
      await page.getByRole("button", { name: "Sign In" }).click();
      await page.waitForFunction(() => !document.body.innerText.includes("Welcome back"), null, { timeout: 30_000 });
      landing[role] = new URL(page.url()).pathname;
      await page.context().storageState({ path: path.join(__dirname, ".auth", `${role}.json`) });
      await page.close();
    }
    fs.writeFileSync(path.join(__dirname, ".auth", "landing.json"), JSON.stringify(landing, null, 2));
  } finally {
    await browser.close();
  }
};
