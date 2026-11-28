import { expect, test } from "@playwright/test";

import { expectAccessible, expectNoSideScroll, shot } from "./helpers";

const PAGES = ["/demo/ACME", "/research", "/about", "/no-such-page"];
const GONE = ["/glossary", "/how-it-works", "/backtests", "/market/ACME"];

test.beforeEach(async ({ page }) => page.addInitScript(() => window.sessionStorage.setItem("mf.intro.seen", "1")));

test("every page: black, the dotted border, the wordmark home, About in the corner, axe clean", async ({ page }) => {
  for (const path of PAGES) {
    await page.goto(path);
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor), path).toBe("rgb(0, 0, 0)");
    await expect(page.locator(".screen-border rect"), path).toHaveCount(1);
    await expect(page.locator(".banner, nav[aria-label=Main], footer .footer-by"), path).toHaveCount(0);
    await expect(page.getByRole("link", { name: "MarketForge, back to the menu" }), path).toBeVisible();
    if (path !== "/about") await expect(page.locator(".corner").getByRole("link", { name: "About" }), path).toBeVisible();
    await page.waitForLoadState("networkidle").catch(() => undefined);
    await expectAccessible(page, path);
  }
});

test("removed pages are gone", async ({ page }) => {
  for (const path of GONE) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 }), path).toHaveText("Not found");
  }
});

test("phone width: no sideways scroll, still accessible", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  for (const path of PAGES) {
    await page.goto(path);
    await page.waitForTimeout(800);
    await expectNoSideScroll(page);
    await expectAccessible(page, `${path} at 375 px`);
    await shot(page, `phone${path.replace(/\//g, "_")}`);
  }
});

test("OpenAPI docs have an Authorize button for the API key", async ({ page }) => {
  await page.goto("/api/docs");
  await expect(page.getByRole("button", { name: /Authorize/ })).toBeVisible({ timeout: 30_000 });
});
