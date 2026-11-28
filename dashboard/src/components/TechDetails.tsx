// Behind the Details toggle (M11, M11c): the feed's position (epoch, seq_no, md_seq), the
// round trip, its internals, the account, a field for an existing API key, and the last
// requests to the gateway.
import { useEffect, useReducer, useState } from "react";

import { tech as C } from "../copy";
import { onRequest, recentRequests, wsUrl } from "../lib/api";
import type { ExecutionsFeed, MarketFeed } from "../lib/feeds";
import { useTick } from "../lib/hooks";
import { formatInt } from "../lib/money";
import { explain, type Explained } from "../lib/rejects";
import { useSession } from "../lib/session";
import { ErrorNote } from "./ErrorNote";
import { Panel } from "./Panel";

export function TechDetails({ feed, executions, state }: {
  feed: MarketFeed | null; executions: ExecutionsFeed | null; state: string;
}) {
  const [, rerender] = useReducer((x: number) => x + 1, 0);
  useEffect(() => onRequest(rerender), []);
  useTick(1000);
  const { session } = useSession();
  const c = feed?.client;
  const s = feed?.stats;
  const age = s?.lastMessageAt ? C.ago(((Date.now() - s.lastMessageAt) / 1000).toFixed(1)) : "–";
  const rows: [string, React.ReactNode, string?][] = [
    [C.connection, state],
    [C.epoch, c?.epoch ?? "–", "epoch"],
    [C.seqNo, c?.seqNo != null ? formatInt(c.seqNo) : "–", "seq-no"],
    [C.mdSeq, c && c.mdSeq >= 0 ? formatInt(c.mdSeq) : "–", "md-seq"],
    [C.rtt, feed?.rttMs != null ? C.ms(feed.rttMs.toFixed(1)) : "–", "rtt"],
    [C.ws, feed ? wsUrl(`/ws/marketdata/${feed.symbol}`) : "–"],
    [C.messages, s?.messages ?? 0],
    [C.lastMessage, age],
    [C.gaps, s?.gaps ?? 0, "gaps"],
    [C.resnapshots, s?.resnapshots ?? 0, "resnapshots"],
    [C.reconnects, s?.reconnects ?? 0],
    [C.closeCode, s?.closeCode ?? "–"],
    [C.executions, executions ? (executions.connected ? C.subscribed : C.connecting) : C.noAccount],
    [C.account, session ? C.accountValue(session.accountId, session.practice) : "–", "account"],
  ];
  return (
    <Panel id="tech" title={C.title} className="tech">
      <div data-testid="tech-details" className="tech-b">
        <dl>
          {rows.map(([k, v, id]) => <div key={k}><dt>{k}</dt><dd className="num" data-testid={id}>{v}</dd></div>)}
        </dl>
        <KeyForm />
        <div className="scroll-x">
          <table className="data">
            <caption className="sr-only">{C.caption}</caption>
            <thead><tr><th scope="col">{C.cols.request}</th><th scope="col" className="num">{C.cols.status}</th>
              <th scope="col" className="num">{C.cols.ms}</th><th scope="col">{C.cols.worker}</th><th scope="col">{C.cols.id}</th></tr></thead>
            <tbody>
              {recentRequests().map((r, i) => (
                <tr key={i}><td className="num">{r.method} {r.path}</td><td className="num">{r.status}</td>
                  <td className="num">{r.ms.toFixed(1)}</td><td className="num">{r.worker ?? "–"}</td>
                  <td className="num">{r.requestId?.slice(0, 12) ?? "–"}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Panel>
  );
}

/** For engineers with a key of their own (and every server without demo mode). */
function KeyForm() {
  const { adoptKey } = useSession();
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Explained | null>(null);
  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await adoptKey(key);
      setKey("");
    } catch (e) {
      setError(explain(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <form className="key-form" onSubmit={submit} aria-label={C.keyForm}>
      <label className="label" htmlFor="api-key">{C.keyLabel}</label>
      <div className="key-row">
        <input id="api-key" type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} />
        <button type="submit" className="btn small" disabled={busy || !key.trim()}>{C.useKey}</button>
      </div>
      {error && <ErrorNote e={error} />}
    </form>
  );
}
