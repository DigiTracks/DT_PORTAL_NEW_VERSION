import { expect, test } from "@playwright/test";

const base = "http://127.0.0.1:4321";

test("home renders the consolidated portal", async ({ page }) => {
  const response = await page.goto(base + "/", { waitUntil: "domcontentloaded" });
  expect(response?.status()).toBe(200);
  await expect(page.locator("h1")).toHaveCount(1);
  await expect(page.locator("main > section")).toHaveCount(6);
  await expect(page.locator("footer")).toBeVisible();
  await expect(page.locator("body")).not.toContainText("MIND ONE Basic");
  await expect(page.locator("body")).not.toContainText("MIND ONE Complete");
  await expect(page.locator(".mindone-product")).toBeVisible();
});

test("catalogue search resolves product ids", async ({ page }) => {
  await page.goto(base + "/products/?q=mindone", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => !document.querySelector(".catalogue-search input")?.disabled, undefined, { timeout: 15_000 });
  await expect(page.locator(".catalogue-search input")).toHaveValue("mindone");
  await expect(page.locator(".catalogue-record")).toHaveCount(1);
  await expect(page.locator(".catalogue-record")).toContainText("MIND ONE");
});

test("unknown routes stay a clean 404", async ({ page }) => {
  const response = await page.goto(base + "/not-a-real-page/", { waitUntil: "domcontentloaded" });
  expect(response?.status()).toBe(404);
  await expect(page).toHaveTitle("Page not found | Digi Tracks");
  await expect(page.locator("meta[name='robots']")).toHaveAttribute("content", /noindex/);
});
