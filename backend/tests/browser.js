import { startDemo } from "../scripts/startDemo.js";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const server = await startDemo();
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await browser.newPage({
    viewport: { width: 1366, height: 900 },
  });
  page.setDefaultTimeout(15000);
  page.on("pageerror", (e) => console.log(e.message));
  const button = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const snap = async (name) => {
    if (!process.argv.includes("--screenshots")) return;
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({
      path: "../screenshots/" + name + ".png",
      fullPage: true,
    });
  };

  await page.goto("http://127.0.0.1:" + server.address().port + "/");
  await page.getByLabel("Email").fill("demo@example.com");
  await page.getByLabel("Password").fill("DemoOnly!2026");
  // Simulate a gateway outage, then recover without reloading the page.
  await page.route(
    "**/api/reports?*",
    (route) => route.fulfill({ status: 503, body: "Service unavailable" }),
    { times: 1 },
  );
  await button("Sign in");
  await page.getByRole("alert").filter({ hasText: "Could not load" }).waitFor();
  assert(await page.getByRole("button", { name: "Add reading" }).isDisabled());
  await button("Retry report");
  await page.getByText("3 of 4").waitFor();
  await snap("dashboard");
  await button("Month to date");
  await snap("month");
  await button("Previous month");
  await button("Add reading");
  const input = page.getByLabel("Glucose value (mg/dl)");
  await input.fill("118");
  await snap("add");
  await input.fill("39");
  await button("Save reading");
  const expectIssue = async (field, message) => {
    await page.getByRole("alert").filter({ hasText: message }).waitFor();
    await field.locator("xpath=self::*[@aria-invalid='true']").waitFor();
    assert.equal(await field.getAttribute("aria-describedby"), "reading-error");
    await page.locator("#reading-error").waitFor();
    assert(await field.evaluate((el) => el === document.activeElement));
  };
  await expectIssue(input, "whole number");
  await input.fill("118");
  const date = page.getByRole("dialog").getByLabel("Date", { exact: true });
  const original = await date.inputValue();
  await date.fill("2999-01-01");
  await button("Save reading");
  await expectIssue(date, "future");
  await date.fill(original);
  const slot = page.getByLabel("Time slot");
  await slot.selectOption("0");
  await button("Save reading");
  await expectIssue(slot, "already exists");
  await slot.selectOption("3");
  assert.equal(await slot.getAttribute("aria-invalid"), null);
  await button("Save reading");
  await page.getByText("4 of 4").waitFor();
  await button("Edit After dinner");
  await input.fill("125");
  await button("Save changes");
  await page
    .locator(".slot")
    .last()
    .locator("b")
    .filter({ hasText: "125" })
    .waitFor();
  await button("Delete After dinner");
  await button("Delete");
  await page.getByText("3 of 4").waitFor();
  await button("Daily");
  await page.setViewportSize({ width: 390, height: 844 });
  assert(
    await page.evaluate(() => document.documentElement.scrollWidth <= 390),
  );
  await snap("mobile");
  await button("Sign out");
  await button("New to Sweety? Create account");
  await page.getByLabel("Full name").fill("Test");
  await page.getByLabel("Email").fill(Date.now() + "@example.com");
  await page.getByLabel("Password").fill("BrowserTest1");
  await button("Create account");
  await page.getByText("0 of 4").waitFor();
  console.log("Browser flows passed");
} finally {
  await browser.close();
  server.close();
}
