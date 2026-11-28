import { execSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

const HERE = dirname(fileURLToPath(import.meta.url));
export const REPO = resolve(HERE, "..", "..");
export const SHOTS = resolve(HERE, "..", "test-results", "screenshots");
const COMPOSE = process.env.MF_COMPOSE
  ?? "docker compose --env-file .env -p mf-test -f deploy/docker-compose.yml -f deploy/docker-compose.test.yml";

export function compose(args: string): string {
  return execSync(`${COMPOSE} ${args}`, { cwd: REPO, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
}

export async function shot(page: Page, name: string): Promise<void> {
  mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true });
}

/** Fades and pulses finished (axe would read a half-faded text as low contrast). */
export async function settled(page: Page): Promise<void> {
  await page.evaluate(() => Promise.all(document.getAnimations()
    .filter((a) => Number.isFinite(a.effect?.getComputedTiming().endTime ?? Infinity))
    .map((a) => a.finished.catch(() => undefined))));
}

/** No serious or critical WCAG 2.1 A/AA violations. */
export async function expectAccessible(page: Page, what: string): Promise<void> {
  await settled(page);
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  const bad = r.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(bad.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(", ")}`), what).toEqual([]);
}

export async function expectNoSideScroll(page: Page): Promise<void> {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
}

/** The live ladder, as the gateway's /book would list it: [price text, qty] per side. */
export async function ladder(page: Page): Promise<{ mdSeq: string; bids: string[][]; asks: string[][] }> {
  return page.evaluate(() => {
    const rows = (sel: string) => [...document.querySelectorAll(sel)].map((tr) =>
      [tr.querySelector("th")!.textContent!.replace("•", "").trim(), tr.querySelector(".q")!.textContent!.replace(/,/g, "")]);
    return { mdSeq: document.querySelector(".ladder-table")!.getAttribute("data-md-seq")!,
             bids: rows("[data-testid=bid-row]"), asks: rows("[data-testid=ask-row]").reverse() };
  });
}

/** The widths of the blank pixel columns between the letters of an element, read from a
 *  screenshot of it (decoded by the page's own canvas). Even gaps mean even letter spacing. */
export async function inkGaps(page: Page, selector: string): Promise<number[]> {
  const png = (await page.locator(selector).screenshot({ animations: "disabled" })).toString("base64");
  return page.evaluate(async (data) => {
    const img = new Image();
    img.src = `data:image/png;base64,${data}`;
    await img.decode();
    const c = document.createElement("canvas");
    c.width = img.width;
    c.height = img.height;
    const g = c.getContext("2d")!;
    g.drawImage(img, 0, 0);
    const px = g.getImageData(0, 0, c.width, c.height).data;
    const ink = (x: number) => {
      for (let y = 0; y < c.height; y++) {
        const i = (y * c.width + x) * 4;
        if (px[i]! + px[i + 1]! + px[i + 2]! > 3 * 64) return true; // blue text on black
      }
      return false;
    };
    const gaps: number[] = [];
    let seen = false, run = 0;
    for (let x = 0; x < c.width; x++) {
      if (ink(x)) {
        if (seen && run) gaps.push(run);
        seen = true;
        run = 0;
      } else if (seen) run++;
    }
    return gaps;
  }, png);
}
