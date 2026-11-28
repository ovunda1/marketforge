// One backtest (M11c): the one-sentence honest summary (including when the result is not
// statistically significant), then the equity curve, drawdown and the gross-vs-net table from
// its metrics.json. A queued or running run says so and reloads itself when it is done.
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import { LineChart } from "../components/Charts";
import { ErrorNote } from "../components/ErrorNote";
import { Panel } from "../components/Panel";
import { run as C, site } from "../copy";
import { api, API_BASE, wsUrl } from "../lib/api";
import { num, pct } from "../lib/format";
import { useAsync } from "../lib/hooks";
import { parseJson } from "../lib/json";
import { explain } from "../lib/rejects";
import { summarizeRun, type RunMetrics } from "../lib/runSummary";
import { strategyLabel } from "./Backtests";

interface GN { gross: number | null; net: number | null }
interface Metrics extends RunMetrics {
  performance: Record<string, GN>;
  series?: { dates: string[]; gross_cum_return: number[]; net_cum_return: number[]; net_drawdown: number[] };
  period?: { start: string; end: string; bars: number };
}
interface View {
  id: string; status: string; error: string | null; metrics: Metrics | null; tearsheet_url: string | null;
  summary: { strategy: string | null; dataset: string; real_data: boolean; costs: boolean; symbols: string[] | null };
}

const ROWS: [string, (v: number | null) => string][] = [
  ["annual_return", (v) => pct(v)], ["volatility", (v) => pct(v)], ["sharpe", (v) => num(v)], ["sortino", (v) => num(v)],
  ["max_drawdown", (v) => pct(v, 1)], ["calmar", (v) => num(v)], ["daily_hit_rate", (v) => pct(v, 1)],
  ["total_return", (v) => pct(v)], ["dsr", (v) => num(v)],
];

export function BacktestRun() {
  const { id = "" } = useParams();
  const view = useAsync(() => api<View>(`/backtests/${encodeURIComponent(id)}`), [id]);
  const [stage, setStage] = useState<string | null>(null);
  const status = view.data?.status;

  // While queued or running: follow progress, and reload the result when it is done.
  useEffect(() => {
    if (!status || status === "done" || status === "failed") return;
    const ws = new WebSocket(wsUrl(`/ws/backtests/${encodeURIComponent(id)}`));
    ws.onmessage = (ev) => {
      const msg = parseJson<{ type: string; stage?: string; status?: string }>(String(ev.data));
      if (msg.type === "status" && msg.status) setStage(msg.status);
      if (msg.type === "progress" && msg.stage) setStage(msg.stage);
      if (msg.type === "done" || msg.type === "failed") view.reload();
    };
    return () => ws.close(1000);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, status]);

  const back = <p className="back"><Link to="/research">{C.back}</Link></p>;
  if (view.error) return <div className="page run">{back}<ErrorNote e={explain(view.error)} /></div>;
  const v = view.data;
  if (!v) return <div className="page run"><p className="empty">{C.loading}</p></div>;
  const m = v.metrics;
  const s = v.summary;
  const run = m ? summarizeRun(m) : null;

  return (
    <div className="page run">
      {back}
      <header className="page-head">
        <h1>{strategyLabel(s.strategy)}</h1>
        <p className="meta dim">
          <span>{s.dataset}</span>
          {m?.period && <span><span className="num">{m.period.start} – {m.period.end}</span> {C.outOfSample}</span>}
          {!s.costs && <span>{C.costsOff}</span>}
        </p>
        {s.symbols && <p className="meta dim">{s.real_data ? C.tickers : C.symbols}: <span className="num">{s.symbols.join(" ")}</span></p>}
      </header>

      {(v.status === "queued" || v.status === "running") && (
        <p className="lead" role="status" data-testid="progress">{C.stages[stage ?? v.status] ?? C.stages.running}</p>
      )}
      {v.status === "failed" && (
        <div className="note error" role="alert" data-testid="run-failed"><strong>{C.failed}</strong><p>{v.error}</p></div>
      )}
      {run && <p className="lead" data-testid="run-summary">{run.sentence}</p>}
      {(run || v.status === "done") && <p className="advice dim" data-testid="not-advice">{site.notAdvice}</p>}

      {m?.series && (
        <>
          <Panel id="equity" title={C.equity}>
            <LineChart title={C.equityChart} dates={m.series.dates}
                       series={[{ key: "net", label: C.net, values: m.series.net_cum_return },
                                { key: "gross", label: C.gross, values: m.series.gross_cum_return }]} />
          </Panel>
          <Panel id="drawdown" title={C.drawdown}>
            <LineChart title={C.drawdownChart} dates={m.series.dates} area short
                       series={[{ key: "net", label: C.drawdownNet, values: m.series.net_drawdown.map((x) => -Math.abs(x)) }]} />
          </Panel>
        </>
      )}

      {m && (
        <Panel id="gross-net" title={C.grossNet}>
          <table className="data gross-net" data-testid="gross-net">
            <caption className="sr-only">{C.grossNetCaption}</caption>
            <thead><tr><th scope="col">{C.metric}</th><th scope="col" className="num">{C.grossCol}</th>
              <th scope="col" className="num">{C.netCol}</th></tr></thead>
            <tbody>
              {ROWS.filter(([k]) => m.performance[k]).map(([k, f]) => (
                <tr key={k}><th scope="row">{C.rows[k]}</th>
                  <td className="num dim">{f(m.performance[k]!.gross)}</td><td className="num">{f(m.performance[k]!.net)}</td></tr>
              ))}
            </tbody>
          </table>
        </Panel>
      )}

      {v.tearsheet_url && <p className="foot"><a href={`${API_BASE}${v.tearsheet_url}`}>{C.tearsheet}</a></p>}
    </div>
  );
}
