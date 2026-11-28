import { expect, test } from "@playwright/test";

import { expectAccessible, expectNoSideScroll, inkGaps, shot } from "./helpers";

const press = (page: import("@playwright/test").Page) => page.getByRole("button", { name: "Press start" });
const menu = (page: import("@playwright/test").Page) => page.getByRole("navigation", { name: "Menu" });

test("the wordmark types out, PRESS START, then the menu; once per session", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "MarketForge", exact: true })).toBeVisible();
  await expect(page.locator(".wordmark .cursor")).toHaveCount(1); // typing
  await expect(press(page)).toBeFocused({ timeout: 3000 });
  await expect(page.locator(".wordmark .untyped, .wordmark .cursor")).toHaveCount(0);
  await expectAccessible(page, "press start");
  await shot(page, "start_press");
  await page.keyboard.press("Enter");
  await expect(menu(page)).toBeVisible();
  await expect(page.getByRole("link", { name: "Demo" })).toBeFocused();
  await page.reload();
  await expect(menu(page)).toBeVisible(); // straight to the menu
  await expect(press(page)).toHaveCount(0);
});

test("the wordmark's letters are evenly spaced, on the start screen and in the corner", async ({ page }) => {
  await page.goto("/");
  await expect(press(page)).toBeFocused({ timeout: 3000 });
  const big = await inkGaps(page, ".wordmark");
  expect(big).toHaveLength(10); // MARKETFORGE: 11 letters
  expect(new Set(big), `gaps ${big}`).toEqual(new Set([big[0]]));
  await page.goto("/about");
  const small = await inkGaps(page, ".brand");
  expect(small).toHaveLength(10);
  expect(new Set(small), `gaps ${small}`).toEqual(new Set([small[0]]));
});

test("any key while typing skips to PRESS START (and does not start)", async ({ page }) => {
  await page.goto("/");
  await page.waitForTimeout(300);
  await page.keyboard.press("Enter");
  await expect(press(page)).toBeVisible();
  await expect(page.locator(".wordmark .untyped, .wordmark .cursor")).toHaveCount(0);
  await expect(menu(page)).toHaveCount(0);
  await page.keyboard.press("Space");
  await expect(menu(page)).toBeVisible();
});

test("the menu: arrows and Tab move the selector, Enter picks", async ({ page }) => {
  await page.addInitScript(() => window.sessionStorage.setItem("mf.intro.seen", "1"));
  await page.goto("/");
  const demo = page.getByRole("link", { name: "Demo" });
  const research = page.getByRole("link", { name: "Research" });
  const selected = page.locator(".menu li.selected");
  await expect(demo).toBeFocused();
  await expect(selected).toHaveText("Demo");
  await page.keyboard.press("ArrowDown");
  await expect(research).toBeFocused();
  await expect(selected).toHaveText("Research");
  await page.keyboard.press("ArrowDown"); // wraps
  await expect(selected).toHaveText("Demo");
  await page.keyboard.press("Tab");
  await expect(selected).toHaveText("Research");
  await expectAccessible(page, "menu");
  await shot(page, "start_menu");
  await page.mouse.click(5, 5); // focus leaves the menu: keys still work
  await page.keyboard.press("ArrowUp");
  await expect(demo).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/demo(\/ACME)?$/);
  await page.goto("/");
  await research.hover();
  await expect(selected).toHaveText("Research");
  await research.click();
  await expect(page).toHaveURL(/\/research$/);
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("nothing types, blinks or marches", async ({ page }) => {
    await page.goto("/");
    await expect(press(page)).toBeVisible();
    await expect(page.locator(".wordmark .untyped, .wordmark .cursor")).toHaveCount(0);
    for (const sel of [".press-start", ".screen-border rect"]) {
      expect(await page.locator(sel).evaluate((el) => getComputedStyle(el).animationName), sel).toBe("none");
    }
    await expectAccessible(page, "reduced motion");
  });
});

test.describe("on a phone at 375 px", () => {
  test.use({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });

  test("taps start and pick; no sideways scroll", async ({ page }) => {
    await page.goto("/");
    await page.locator("body").tap({ position: { x: 180, y: 600 } }); // skips the typing
    await expect(press(page)).toBeVisible();
    await expectNoSideScroll(page);
    await shot(page, "phone_start_press");
    const gaps = await inkGaps(page, ".wordmark");
    expect(gaps).toHaveLength(10);
    expect(new Set(gaps), `gaps ${gaps}`).toEqual(new Set([gaps[0]]));
    await page.locator("body").tap({ position: { x: 180, y: 600 } });
    await expect(menu(page)).toBeVisible();
    await expectNoSideScroll(page);
    await expectAccessible(page, "menu at 375 px");
    await shot(page, "phone_start_menu");
    await page.getByRole("link", { name: "Research" }).tap();
    await expect(page).toHaveURL(/\/research$/);
  });
});

test("About sits in the corner: one paragraph and the code", async ({ page }) => {
  await page.goto("/about");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("About");
  await expect(page.getByRole("link", { name: "Code on GitHub" })).toHaveAttribute("href", /github\.com\/ovunda1\/marketforge/);
  await expectAccessible(page, "about");
  await page.getByRole("link", { name: "MarketForge, back to the menu" }).click();
  await expect(page).toHaveURL(/\/$/);
});
