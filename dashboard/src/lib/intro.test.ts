import { afterEach, describe, expect, it, vi } from "vitest";

import { introSeen, lettersAt, markIntroSeen, menuMove, nudge, TYPE_DELAY_MS, TYPE_MS } from "./intro";

afterEach(() => vi.unstubAllGlobals());

describe("the typing intro", () => {
  it("starts on black, types every letter within the typing time, and stops at the word's end", () => {
    expect(lettersAt(0, 11)).toBe(0);
    expect(lettersAt(TYPE_DELAY_MS, 11)).toBe(1);
    expect(lettersAt(TYPE_DELAY_MS + TYPE_MS - 1, 11)).toBe(11);
    expect(lettersAt(60_000, 11)).toBe(11);
    const counts = Array.from({ length: 1400 }, (_, ms) => lettersAt(ms, 11));
    expect(counts.every((c, i) => i === 0 || c >= counts[i - 1]!)).toBe(true);
  });
  it("plays once per session (sessionStorage) and still plays when storage is blocked", () => {
    const data = new Map<string, string>();
    vi.stubGlobal("window", { sessionStorage: { getItem: (k: string) => data.get(k) ?? null,
                                                setItem: (k: string, v: string) => void data.set(k, v) } });
    expect(introSeen()).toBe(false);
    markIntroSeen();
    expect(introSeen()).toBe(true);
    vi.stubGlobal("window", { get sessionStorage() { throw new Error("blocked"); } });
    expect(() => markIntroSeen()).not.toThrow();
    expect(introSeen()).toBe(false);
  });
});

describe("the menu's keys", () => {
  it("arrows wrap around, Home and End jump, other keys are left alone", () => {
    expect(menuMove(0, "ArrowDown", 2)).toBe(1);
    expect(menuMove(1, "ArrowDown", 2)).toBe(0);
    expect(menuMove(0, "ArrowUp", 2)).toBe(1);
    expect(menuMove(1, "Home", 2)).toBe(0);
    expect(menuMove(0, "End", 2)).toBe(1);
    expect(menuMove(0, "Enter", 2)).toBeNull();
    expect(menuMove(0, "Tab", 2)).toBeNull();
  });
});

describe("the wordmark's spacing", () => {
  it("nudges only the letters Press Start 2P centres in their cell (T), in either case", () => {
    expect([..."MARKETFORGE"].map(nudge)).toEqual([undefined, undefined, undefined, undefined, undefined, "nudge",
                                                   undefined, undefined, undefined, undefined, undefined]);
    expect(nudge("t")).toBe("nudge");
  });
});
