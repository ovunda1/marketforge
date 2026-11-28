// The start screen (M11c): the wordmark types out once per session, then PRESS START,
// then the menu. The timing and the menu's keyboard rules are plain functions so the
// tests can check them without a browser.
import { useEffect, useState } from "react";

const SEEN_KEY = "mf.intro.seen";

/** Total typing time and the pause on black before the first letter. */
export const TYPE_MS = 1000;
export const TYPE_DELAY_MS = 250;

/** Press Start 2P draws most capitals flush left in their 8x8 cell, leaving one empty pixel
 *  column on the right; T is centred, so it sits a column further from the letter before it
 *  ("MARKE TFORGE"). Such letters get the class "nudge", which pulls them left by 1/8 em. */
const CENTRED = new Set(["T"]);
export const nudge = (ch: string): string | undefined => (CENTRED.has(ch.toUpperCase()) ? "nudge" : undefined);

export function introSeen(): boolean {
  try {
    return window.sessionStorage.getItem(SEEN_KEY) === "1";
  } catch {
    return false; // storage blocked: play the intro
  }
}

export function markIntroSeen(): void {
  try {
    window.sessionStorage.setItem(SEEN_KEY, "1");
  } catch {
    // storage blocked: the intro plays again next visit
  }
}

/** How many letters of a word of `n` letters are typed `ms` after the intro begins. */
export function lettersAt(ms: number, n: number): number {
  if (ms < TYPE_DELAY_MS) return 0;
  return Math.min(n, Math.floor(((ms - TYPE_DELAY_MS) * n) / TYPE_MS) + 1);
}

/** The menu row a key moves the selector to, or null for a key the menu ignores. */
export function menuMove(i: number, key: string, n: number): number | null {
  switch (key) {
    case "ArrowDown": case "ArrowRight": return (i + 1) % n;
    case "ArrowUp": case "ArrowLeft": return (i - 1 + n) % n;
    case "Home": return 0;
    case "End": return n - 1;
    default: return null;
  }
}

export function useReducedMotion(): boolean {
  const query = "(prefers-reduced-motion:reduce)";
  const [reduce, setReduce] = useState(() => typeof window !== "undefined" && window.matchMedia?.(query).matches);
  useEffect(() => {
    const mq = window.matchMedia?.(query);
    if (!mq) return;
    const on = () => setReduce(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return reduce;
}
