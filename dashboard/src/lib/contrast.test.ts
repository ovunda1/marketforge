// Color contrast of the design tokens (M11c), read from app.css itself: every text color
// (the blue, its quieter shade, buy green, sell red) meets WCAG AA (4.5:1) on black, and no
// color is written anywhere in the stylesheet except as a token in :root. Press Start 2P is
// the wordmark's alone; everything else is Geist, numbers Geist Mono.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

const css = readFileSync(fileURLToPath(new URL("../styles/app.css", import.meta.url)), "utf8");
const bare = css.replace(/\/\*[\s\S]*?\*\//g, "");
const rootStart = bare.indexOf(":root {");
const root = bare.slice(rootStart, bare.indexOf("}", rootStart));
function token(name: string): string {
  const m = root.match(new RegExp(`--${name}:\\s*#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\\b`));
  if (!m) throw new Error(`--${name} not found in :root`);
  const h = m[1]!;
  return `#${h.length === 3 ? [...h].map((c) => c + c).join("") : h}`;
}
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

describe("design tokens", () => {
  it("computes contrast like WCAG", () => {
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrast("#777777", "#ffffff")).toBeCloseTo(4.48, 2);
  });
  it("the ground is pure black", () => {
    expect(token("bg")).toBe("#000000");
  });
  it.each(["ink", "ink-dim", "buy", "sell"])("text %s on black meets AA (4.5:1)", (fg) => {
    expect(contrast(token(fg), token("bg"))).toBeGreaterThanOrEqual(4.5);
  });
  it.each(["buy", "sell"])("black text on a %s fill (the selected side) meets AA", (fill) => {
    expect(contrast(token("bg"), token(fill))).toBeGreaterThanOrEqual(4.5);
  });
  it("no color outside the tokens: no hex, rgb or named color in a rule, no glow or gradient", () => {
    const rules = bare.slice(0, rootStart) + bare.slice(bare.indexOf("}", rootStart) + 1);
    expect(rules).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(rules).not.toMatch(/\b(rgba?|hsla?)\(/);
    expect(rules).not.toMatch(/(box|text)-shadow|gradient\(|drop-shadow/);
    expect(rules).not.toMatch(/(^|[;{\s])(color|background|fill|stroke|border[a-z-]*):[^;}]*\b(white|black|red|green|blue|gray|grey)\b/);
  });
});

describe("typography", () => {
  const rules = bare.split("}").map((r) => r.trim()).filter(Boolean);
  it("Press Start 2P only for the MARKETFORGE wordmark (start screen and corner)", () => {
    const pixel = rules.filter((r) => /var\(--pixel\)/.test(r) && !r.startsWith(":root"));
    expect(pixel.map((r) => r.slice(0, r.indexOf("{")).trim()).sort()).toEqual([".brand", ".wordmark"]);
  });
  it("UI text in Geist, numbers in Geist Mono, no VT323", () => {
    expect(root).toMatch(/--sans:\s*"Geist"/);
    expect(root).toMatch(/--mono:\s*"Geist Mono"/);
    expect(rules.find((r) => r.startsWith("body"))).toMatch(/var\(--sans\)/);
    expect(rules.find((r) => r.startsWith(".num"))).toMatch(/var\(--mono\)/);
    expect(css).not.toMatch(/VT323/);
  });
});
