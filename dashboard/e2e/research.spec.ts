import { expect, test } from "@playwright/test";

import { expectAccessible, expectNoSideScroll, shot } from "./helpers";

test("the list puts the showcase runs first, labelled as historical data", async ({ page }) => {
  await page.goto("/research");
  const showcase = page.locator("#showcase");
  await expect(showcase.getByTestId("run-row")).toHaveCount(2);
  await expect(showcase).toContainText("historical data");
  await expect(showcase.getByTestId("run-row").first()).toContainText(/Sharpe\s+-?\d+\.\d{2}/);
  await expect(showcase).toContainText("Not significant");
  await expect(page.getByTestId("not-advice")).toHaveText("Backtests use historical data and are not investment advice.");
  for (const gone of ["[data-testid=new-backtest]", "[data-testid=overfitting-note]", ".term", "a[href='/backtests/new']"]) {
    await expect(page.locator(gone), gone).toHaveCount(0);
  }
  await shot(page, "research");
  await expectAccessible(page, "research");
});

test("a showcase run: the honest summary, equity, drawdown and gross vs net", async ({ page }) => {
  await page.goto("/research");
  await page.locator("#showcase").getByRole("link", { name: "Time-series momentum" }).click();
  await expect(page).toHaveURL(/\/research\/showcase-tsmom$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Time-series momentum");
  await expect(page.getByTestId("run-summary")).toContainText("That is not statistically significant");
  await expect(page.locator(".meta").first()).toContainText("historical data");
  await expect(page.locator("#equity svg.chart")).toBeVisible();
  await expect(page.locator("#drawdown svg.chart")).toBeVisible();
  await expect(page.getByTestId("gross-net")).toContainText("Deflated Sharpe ratio");
  await expect(page.getByTestId("not-advice")).toBeVisible();
  await expect(page.locator("#costs")).toHaveCount(0);
  // The chart reads out from the keyboard.
  await page.locator("#equity svg.chart").focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("#equity .chart-tip")).toContainText("After costs");
  await page.keyboard.press("Escape");
  await shot(page, "research-run");
  await expectAccessible(page, "research run");
  await page.getByRole("link", { name: "Research" }).first().click();
  await expect(page).toHaveURL(/\/research$/);
});

test("a run made on this server shows up, follows its progress and reads like the showcase", async ({ page, request }) => {
  test.setTimeout(240_000);
  const key = (await (await request.post("/api/practice-accounts")).json()).api_key as string;
  const catalog = await (await request.get("/api/backtests/catalog")).json();
  const ds = catalog.datasets.find((d: { id: string }) => d.id === "synthetic");
  const form = { dataset: "synthetic", strategy: "tsmom", start: ds.start, end: ds.end, symbols: ["AAA", "BBB", "CCC"],
                 train_years: 2, costs: true,
                 params: { lookback: [60], vol_window: [20], target_vol: [0.1], max_leverage: [1.0] } };
  const res = await request.post("/api/backtests", { data: { form }, headers: { "X-API-Key": key } });
  expect(res.status()).toBe(202);
  const { id } = await res.json();
  await page.goto(`/research/${id}`);
  await expect(page.getByTestId("run-summary")).toContainText("After costs, this strategy", { timeout: 200_000 });
  await expect(page.getByTestId("run-summary")).toContainText("statistically significant");
  await expect(page.locator(".meta").last()).toContainText("Symbols: AAA BBB CCC");
  await expect(page.locator("#equity svg.chart")).toBeVisible();
  await page.goto("/research");
  await expect(page.locator("#runs").getByTestId("run-row").first()).toContainText("Synthetic");
});

test.describe("on a phone at 375 px", () => {
  test.use({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });

  test("the list and a run fit without sideways scroll", async ({ page }) => {
    await page.goto("/research");
    await expect(page.locator("#showcase").getByTestId("run-row").first()).toBeVisible();
    await expectNoSideScroll(page);
    await expectAccessible(page, "research at 375 px");
    await shot(page, "phone_research");
    await page.goto("/research/showcase-xsmom");
    await expect(page.locator("#equity svg.chart")).toBeVisible();
    await expectNoSideScroll(page);
    await expectAccessible(page, "research run at 375 px");
    await shot(page, "phone_research-run");
  });
});
