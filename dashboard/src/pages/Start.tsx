// The start screen (M11c, route /): the wordmark types out, PRESS START, then the menu.
// The intro plays once per session; any key while it types skips to PRESS START. With
// reduced motion nothing types or blinks: the wordmark is whole and PRESS START is steady.
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { MenuArrow } from "../components/MenuArrow";
import { site, start as C } from "../copy";
import { introSeen, lettersAt, nudge, markIntroSeen, menuMove, TYPE_DELAY_MS, TYPE_MS, useReducedMotion } from "../lib/intro";

type Phase = "type" | "press" | "menu";

const ITEMS = [{ to: "/demo", label: C.demo }, { to: "/research", label: C.research }];
const HOLD_MS = 250; // the full word rests a moment before PRESS START

export function Start() {
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState<Phase>(() => (introSeen() ? "menu" : reduce ? "press" : "type"));
  const [typed, setTyped] = useState(0);
  const word = site.name;

  const begin = useCallback(() => {
    markIntroSeen();
    setPhase("menu");
  }, []);

  useEffect(() => {
    if (phase !== "type") return;
    const t0 = performance.now();
    const id = window.setInterval(() => {
      const ms = performance.now() - t0;
      setTyped(lettersAt(ms, word.length));
      if (ms >= TYPE_DELAY_MS + TYPE_MS + HOLD_MS) setPhase("press");
    }, 30);
    return () => window.clearInterval(id);
  }, [phase, word.length]);

  useEffect(() => {
    if (phase === "menu") return;
    const onKey = (e: KeyboardEvent) => {
      if (phase === "type") {
        if (e.key !== "Tab") e.preventDefault();
        setPhase("press");
      } else if (!e.repeat && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        begin();
      }
    };
    const onClick = () => (phase === "type" ? setPhase("press") : begin());
    document.addEventListener("keydown", onKey);
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("click", onClick);
    };
  }, [phase, begin]);

  const shown = phase === "type" ? typed : word.length;
  return (
    <div className="start">
      <h1 className="wordmark">
        <span className="sr-only">{word}</span>
        <span aria-hidden="true">
          {[...word].map((ch, i) => (
            <span key={i} className={[nudge(ch), i < shown ? undefined : i === shown && phase === "type" ? "cursor" : "untyped"]
              .filter(Boolean).join(" ") || undefined}>{ch}</span>
          ))}
        </span>
      </h1>
      <div className="start-below">
        {phase === "press" && <PressStart onStart={begin} steady={reduce} />}
        {phase === "menu" && <Menu />}
      </div>
    </div>
  );
}

function PressStart({ onStart, steady }: { onStart: () => void; steady: boolean }) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);
  return (
    <button ref={ref} type="button" className={`press-start fade-in${steady ? "" : " blink"}`} onClick={onStart}>
      {C.press}
    </button>
  );
}

function Menu() {
  const [sel, setSel] = useState(0);
  const refs = useRef<(HTMLAnchorElement | null)[]>([]);
  const navigate = useNavigate();
  useEffect(() => refs.current[0]?.focus({ preventScroll: true }), []);

  // Arrows and Enter work even when focus has left the menu (a click on the black).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (refs.current.includes(document.activeElement as HTMLAnchorElement)) return;
      if (e.target instanceof HTMLElement && e.target.closest("a,button,input,select,textarea")) return;
      const next = menuMove(sel, e.key, ITEMS.length);
      if (next !== null) {
        e.preventDefault();
        setSel(next);
        refs.current[next]?.focus();
      } else if (e.key === "Enter") {
        navigate(ITEMS[sel]!.to);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [sel, navigate]);

  return (
    <nav className="menu fade-in" aria-label={C.menuLabel}>
      <ul onKeyDown={(e) => {
        const next = menuMove(sel, e.key, ITEMS.length);
        if (next === null) return;
        e.preventDefault();
        refs.current[next]?.focus();
      }}>
        {ITEMS.map((it, i) => (
          <li key={it.to} className={i === sel ? "selected" : undefined}>
            <MenuArrow />
            <Link ref={(el) => { refs.current[i] = el; }} to={it.to} onFocus={() => setSel(i)}
                  onMouseEnter={(e) => e.currentTarget.focus({ preventScroll: true })}>
              {it.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
