// The frame (M11c): black, the dotted screen border, the wordmark back to the menu on every
// page but the start screen, a short fade between screens, and About in the corner.
import { useEffect } from "react";
import { Link, Route, Routes, useLocation } from "react-router-dom";

import { ScreenBorder } from "./components/ScreenBorder";
import { site } from "./copy";
import { nudge } from "./lib/intro";
import { About } from "./pages/About";
import { BacktestRun } from "./pages/BacktestRun";
import { Backtests } from "./pages/Backtests";
import { Market } from "./pages/Market";
import { NotFound } from "./pages/NotFound";
import { Start } from "./pages/Start";

const T = site.titles;
const TITLES: [RegExp, string][] = [[/^\/demo/, T.demo], [/^\/research\/./, T.run], [/^\/research/, T.research],
  [/^\/about/, T.about], [/^\/$/, T.start]];

export function App() {
  const { pathname } = useLocation();
  const isStart = pathname === "/";
  useEffect(() => {
    const t = TITLES.find(([re]) => re.test(pathname))?.[1] ?? T.notFound;
    document.title = isStart ? site.name : `${t} · ${site.name}`;
  }, [pathname, isStart]);
  const screen = pathname.split("/")[1] ?? "";
  return (
    <div className="frame">
      <ScreenBorder />
      {!isStart && <a className="skip" href="#main">{site.skip}</a>}
      {!isStart && (
        <header className="top">
          <Link className="brand" to="/" aria-label={site.home}>
            {[...site.name].map((ch, i) => <span key={i} className={nudge(ch)} aria-hidden="true">{ch}</span>)}
          </Link>
        </header>
      )}
      <main id="main" tabIndex={-1} key={screen} className="fade-in">
        <Routes>
          <Route path="/" element={<Start />} />
          <Route path="/demo" element={<Market />} />
          <Route path="/demo/:symbol" element={<Market />} />
          <Route path="/research" element={<Backtests />} />
          <Route path="/research/:id" element={<BacktestRun />} />
          <Route path="/about" element={<About />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <footer className="corner">
        {screen !== "about" && <Link to="/about">{site.nav.about}</Link>}
      </footer>
    </div>
  );
}
