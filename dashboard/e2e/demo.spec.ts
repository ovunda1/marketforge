import { expect, test, type Page } from "@playwright/test";

import { compose, expectAccessible, expectNoSideScroll, ladder, shot } from "./helpers";

const fmt = (ticks: number) => { // tick 0.01, as text: no floating point
  const s = String(ticks).padStart(3, "0");
  return `${s.slice(0, -2)}.${s.slice(-2)}`;
};

async function bestBid(page: Page): Promise<number> {
  const book = JSON.parse(await page.evaluate(async () => (await fetch("/api/book/ACME?depth=1")).text()));
  return book.bids[0][0] as number;
}

/** The page's ladder equals GET /book at the same md_seq (retried: the bot keeps trading). */
async function ladderMatchesBook(page: Page): Promise<void> {
  await expect.poll(async () => {
    const before = await ladder(page);
    const book = await page.evaluate(async () => (await fetch("/api/book/ACME?depth=8")).text());
    const after = await ladder(page);
    const b = JSON.parse(book);
    if (String(b.md_seq) !== before.mdSeq || before.mdSeq !== after.mdSeq) return "moved";
    const want = { bids: b.bids.map((l: number[]) => [fmt(l[0]!), String(l[1])]),
                   asks: b.asks.map((l: number[]) => [fmt(l[0]!), String(l[1])]) };
    return JSON.stringify({ bids: before.bids, asks: before.asks }) === JSON.stringify(want) ? "equal" : "different";
  }, { timeout: 30_000, intervals: [100, 200, 300] }).toBe("equal");
}

test("the book matches the gateway's, the trades move, and nothing else is on the page", async ({ page }) => {
  await page.goto("/demo");
  await expect(page).toHaveURL(/\/demo\/ACME$/);
  await expect(page.getByTestId("conn-state")).toHaveText("Live");
  await expect(page.getByTestId("bid-row").first()).toBeVisible();
  await ladderMatchesBook(page);
  const first = await page.getByTestId("tape").locator("tr").first().textContent();
  await expect.poll(async () => page.getByTestId("tape").locator("tr").first().textContent(), { timeout: 30_000 })
    .not.toBe(first);
  await expect(page.getByTestId("last-price")).toHaveText(/^\d+\.\d{2}$/);
  await expect(page.locator(".tag")).toHaveText("Simulated");
  for (const gone of [".banner", ".tour", "[data-testid=try-trading]", ".info", ".term", "[data-testid=tech-details]"]) {
    await expect(page.locator(gone), gone).toHaveCount(0);
  }
  await shot(page, "demo");
  await expectAccessible(page, "demo");
});

test("the first order opens a practice account silently; rest, cancel, fill, hold", async ({ page }) => {
  await page.goto("/demo/ACME");
  await expect(page.locator("#account")).toHaveCount(0); // no account yet
  await expect(page.locator("#price")).toHaveValue(/^\d+\.\d{2}$/); // a buy: pre-filled with the best ask
  const low = (await bestBid(page)) - 300;
  await page.locator("#price").fill(fmt(low));
  await expect(page.getByTestId("order-summary")).toContainText(`at $${fmt(low)} or less`);
  await expect(page.getByTestId("place-order")).toHaveText("Buy ACME");
  await page.getByTestId("place-order").click();
  await expect(page.getByTestId("order-result")).toContainText("In the book");
  const stored = await page.evaluate(() => ({ session: window.sessionStorage.getItem("mf.session"),
                                              localKeys: Object.keys(window.localStorage) }));
  expect(JSON.parse(stored.session!).apiKey).toMatch(/^mf_[0-9a-f]{8}_/);
  expect(stored.localKeys).toEqual([]);
  const orders = page.getByTestId("account-orders");
  await expect(orders).toContainText(fmt(low));
  await orders.getByRole("button", { name: /^Cancel buy/ }).click();
  await expect(orders).toContainText("No open orders.");

  await page.locator("#order .seg label", { hasText: "Market" }).click();
  await expect(page.getByTestId("order-summary")).toContainText("at the best prices available now");
  await page.getByTestId("place-order").click();
  await expect(page.getByTestId("order-result")).toContainText(/Filled|Partly filled|Bought/);
  await page.getByRole("tab", { name: "Positions" }).click();
  await expect(page.getByTestId("account-positions")).toContainText("ACME");
  await expect(page.getByTestId("pnl-ACME")).toHaveText(/\$\d/);
  await shot(page, "demo-trading");
  await expectAccessible(page, "demo with an account");

  await page.reload(); // the key survives a reload in the same tab, not another tab
  await expect(page.locator("#account")).toBeVisible();
  const other = await page.context().newPage();
  await other.goto("/demo/ACME");
  await expect(other.getByTestId("place-order")).toBeVisible();
  await expect(other.locator("#account")).toHaveCount(0);
});

test("rejects explain themselves and suggest a fix", async ({ page }) => {
  await page.goto("/demo/ACME");
  await page.locator("#price").fill("41.995"); // off the tick grid: caught as you type
  await expect(page.locator("#price-hint")).toHaveText("Prices move in steps of 0.01. Try 41.99 or 42.00.");
  await page.locator("#price").fill(fmt((await bestBid(page)) - 300));
  await page.locator("#qty").fill("200000"); // above max_qty (deploy/config/risk.yaml)
  await page.getByTestId("place-order").click();
  const alert = page.getByRole("alert");
  await expect(alert).toContainText("That quantity is above the limit");
  await expect(alert).toContainText("What to do: Split it into smaller orders.");
  await expect(alert).not.toContainText("MAX_QTY"); // codes only with Details on
  await page.locator("#qty").fill("10");
  await page.locator("#tif").selectOption("fok");
  await expect(page.getByTestId("order-summary")).toContainText("so it would be rejected without trading");
  await page.getByTestId("place-order").click();
  await expect(page.getByRole("alert")).toContainText("It couldn't fill completely, so nothing traded");
});

test("trading works from the keyboard alone", async ({ page }) => {
  await page.goto("/demo/ACME");
  const reach = async (selector: string) => {
    for (let i = 0; i < 80; i++) {
      if (await page.evaluate((s) => document.activeElement?.matches(s) ?? false, selector)) return;
      await page.keyboard.press("Tab");
    }
    throw new Error(`could not tab to ${selector}`);
  };
  await page.locator("body").click({ position: { x: 5, y: 5 } });
  await reach("input[name=side][value=buy]");
  await page.keyboard.press("ArrowRight"); // radio group: Sell
  await expect(page.locator("input[name=side][value=sell]")).toBeChecked();
  await page.keyboard.press("ArrowLeft");
  await reach("#qty");
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("5");
  await reach("#price");
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type(fmt((await bestBid(page)) - 400));
  await reach("[data-testid=place-order]");
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("order-result")).toContainText("In the book");
  await reach("button[aria-label^='Cancel buy']");
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("account-orders")).toContainText("No open orders.");
});

test("epoch, seq_no and latency stay behind Details", async ({ page }) => {
  await page.goto("/demo/ACME");
  await expect(page.getByTestId("conn-state")).toHaveText("Live");
  await expect(page.locator("body")).not.toContainText("seq_no");
  await expect(page.getByTestId("tape").locator("tr").first().locator("td")).toHaveCount(3);
  await page.getByTestId("tech-toggle").click();
  await expect(page.getByTestId("tech-toggle")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("tech-details")).toContainText("Messages");
  await expect(page.getByTestId("tape").locator("tr").first().locator("td")).toHaveCount(4); // seq_no column
  await expect.poll(async () => page.getByTestId("rtt").textContent(), { timeout: 15_000 }).toMatch(/ms$/);
  await expectNoSideScroll(page);
  await shot(page, "demo-details");
  await expectAccessible(page, "demo details");
  await page.getByTestId("tech-toggle").click();
  await expect(page.getByTestId("tech-details")).toHaveCount(0);
});

test("a matcher restart (new epoch) resynchronises the page", async ({ page }) => {
  await page.goto("/demo/ACME");
  await page.getByTestId("tech-toggle").click();
  await expect(page.getByTestId("conn-state")).toHaveText("Live");
  const epoch = Number(await page.getByTestId("epoch").textContent());
  compose("restart matcher");
  await expect.poll(async () => Number(await page.getByTestId("epoch").textContent()), { timeout: 60_000 })
    .toBeGreaterThan(epoch);
  await expect(page.getByTestId("conn-state")).toHaveText("Live", { timeout: 30_000 });
  await ladderMatchesBook(page);
});

test("Demo never shows a real ticker", async ({ page }) => {
  const universe = ["SPY", "QQQ", "IWM", "EFA", "EEM", "TLT", "IEF", "LQD", "HYG", "GLD", "SLV", "DBC", "VNQ", "XLB",
                    "XLE", "XLF", "XLI", "XLK", "XLP", "XLU", "XLV", "XLY", "AAPL", "MSFT", "BTCUSD"];
  for (const sym of ["ACME", "GLOBEX", "INITECH"]) {
    await page.goto(`/demo/${sym}`);
    await expect(page.getByTestId("conn-state")).toHaveText("Live");
    const text = await page.locator("body").innerText();
    for (const t of universe) expect(text, `${t} on /demo/${sym}`).not.toMatch(new RegExp(`\\b${t}\\b`));
  }
});

test("the switcher lists only the demo market; test symbols open by URL alone", async ({ page }) => {
  const all = JSON.parse(await (await page.request.get("/api/instruments")).text()).instruments as { symbol: string }[];
  expect(all.map((i) => i.symbol)).toEqual(expect.arrayContaining(["SMOKE", "AAA", "HALT", "RISK"])); // the test stack
  await page.goto("/demo");
  const switcher = page.getByRole("navigation", { name: "Symbols" }).getByRole("link");
  await expect(switcher).toHaveText(["ACME", "GLOBEX", "INITECH"]);
  await page.goto("/demo/AAA");
  await expect(page.getByTestId("conn-state")).toHaveText("Live");
  await expect(page.getByTestId("place-order")).toHaveText("Buy AAA");
  await expect(switcher).toHaveText(["ACME", "GLOBEX", "INITECH"]);
  await expect(page.getByRole("navigation", { name: "Symbols" }).locator("[aria-current]")).toHaveCount(0);
});

test("a symbol with no trades yet shows a quiet dash for its last price", async ({ page }) => {
  const sym = "HHH"; // nothing in this suite trades it
  const trades = JSON.parse(await (await page.request.get(`/api/trades/${sym}`)).text()).trades as unknown[];
  test.skip(trades.length > 0, `${sym} has traded on this stack (kept from an earlier run)`);
  await page.goto(`/demo/${sym}`);
  await expect(page.getByTestId("conn-state")).toHaveText("Live");
  const last = page.getByTestId("last-price");
  await expect(last).toHaveText("—No trades yet");
  await expect(last).toHaveClass(/\bnone\b/);
  expect((await last.boundingBox())!.height).toBeGreaterThan(40); // the price area keeps its size
  await expectAccessible(page, "demo without a last trade");
});

test.describe("on a phone at 375 px", () => {
  test.use({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });

  test("no sideways scroll; the book, the form and the trades stack", async ({ page }) => {
    await page.goto("/demo/ACME");
    await expect(page.getByTestId("bid-row").first()).toBeVisible();
    await expect(page.getByTestId("tape")).toBeVisible();
    await expect(page.locator("#account")).toHaveCount(0);
    await expectAccessible(page, "demo at 375 px");
    await expectNoSideScroll(page);
    await shot(page, "phone_demo");
  });
});

