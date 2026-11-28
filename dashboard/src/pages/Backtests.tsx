// Research (M11c): the showcase runs first, then every run on this server, newest first. Each
// row: strategy, data, out-of-sample years, net Sharpe and whether that is significant. Real
// tickers appear only on these pages, and the data is always named as historical.
import { Link } from "react-router-dom";

import { ErrorNote } from "../components/ErrorNote";
import { MenuArrow } from "../components/MenuArrow";
import { Panel } from "../components/Panel";
import { research as C, site, strategies } from "../copy";
import { api } from "../lib/api";
import { useAsync } from "../lib/hooks";
import { explain } from "../lib/rejects";
import { DSR_THRESHOLD } from "../lib/runSummary";

interface Headline { sharpe: { gross: number; net: number }; dsr?: { net: number };
                     period?: { start: string; end: string } }
interface RunRow {
  id: string; status: string; featured: boolean; strategy: string | null; dataset: string; real_data: boolean;
  start: string | null; end: string | null; headline: Headline | null;
}
interface RunList { runs: RunRow[]; featured: RunRow[] }

export const strategyLabel = (s: string | null) => strategies[s ?? ""] ?? s ?? C.backtest;

function years(r: RunRow): string {
  const p = r.headline?.period ?? (r.start ? { start: r.start, end: r.end ?? "" } : null);
  return p ? `${p.start.slice(0, 4)}–${p.end.slice(0, 4)}` : "";
}

function Row({ r }: { r: RunRow }) {
  const h = r.headline;
  return (
    <li data-testid="run-row">
      <MenuArrow />
      <div className="run-name">
        <Link to={`/research/${r.id}`}>{strategyLabel(r.strategy)}</Link>
        <span className="dim">{r.dataset}</span>
      </div>
      <span className="num dim">{years(r)}</span>
      {h ? <>
        <span><span className="k">{C.sharpe}</span> <span className="num">{h.sharpe.net.toFixed(2)}</span></span>
        <span>{h.dsr ? (h.dsr.net >= DSR_THRESHOLD ? C.significant : C.notSignificant) : ""}</span>
      </> : <span className="run-status dim">{C.status[r.status] ?? r.status}</span>}
    </li>
  );
}

export function Backtests() {
  const list = useAsync(() => api<RunList>("/backtests?limit=100"), []);
  const d = list.data;
  return (
    <div className="page research">
      <header className="page-head">
        <h1>{C.title}</h1>
        <p className="advice dim" data-testid="not-advice">{site.notAdvice}</p>
      </header>
      {list.error ? <ErrorNote e={explain(list.error)} /> : null}
      {!d && !list.error && <p className="empty">{C.loading}</p>}
      {d && d.featured.length > 0 && (
        <Panel id="showcase" title={C.showcase}>
          <ul className="runs">{d.featured.map((r) => <Row key={r.id} r={r} />)}</ul>
        </Panel>
      )}
      {d && d.runs.length > 0 && (
        <Panel id="runs" title={C.server}>
          <ul className="runs">{d.runs.map((r) => <Row key={r.id} r={r} />)}</ul>
        </Panel>
      )}
    </div>
  );
}
