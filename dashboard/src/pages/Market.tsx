// Demo (M11, M11c): the live market and nothing else. Symbol switcher and last price, the
// order book as the focal point, the order form and recent trades beside it, your open
// orders and positions below. A small SIMULATED tag and the Details toggle sit in the top
// corner; epoch, seq_no and latency live behind Details. Symbols are fictional.
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";

import { AccountPanel } from "../components/AccountPanel";
import { ErrorNote } from "../components/ErrorNote";
import { Ladder } from "../components/Ladder";
import { MenuArrow } from "../components/MenuArrow";
import { OrderForm } from "../components/OrderForm";
import { Tape } from "../components/Tape";
import { TechDetails } from "../components/TechDetails";
import { market as C } from "../copy";
import { ExecutionsFeed } from "../lib/feeds";
import { useInstruments, useMarketFeed } from "../lib/hooks";
import { formatTicks } from "../lib/money";
import { explain } from "../lib/rejects";
import { useSession } from "../lib/session";
import { useTech } from "../lib/tech";

export function Market() {
  const { symbol: param } = useParams();
  const instruments = useInstruments();
  const list = instruments.data ?? [];
  const symbol = param ?? null;
  const instrument = list.find((i) => i.symbol === symbol) ?? null;
  const feed = useMarketFeed(instrument ? instrument.symbol : null);
  const { session } = useSession();
  const { show, toggle } = useTech();
  const [picked, setPicked] = useState<{ price: number; n: number } | null>(null);
  const [refresh, setRefresh] = useState<{ seqNo: number | null; n: number }>({ seqNo: null, n: 0 });
  const [mine, setMine] = useState<Set<number>>(new Set());
  const [executions, setExecutions] = useState<ExecutionsFeed | null>(null);
  const [, setExecState] = useState(0);
  const pending = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Execution reports (fills, cancels by others' trades): refresh the account panel, batched.
  useEffect(() => {
    if (!session) return;
    const ex = new ExecutionsFeed(session.apiKey, (r) => {
      if (pending.current) clearTimeout(pending.current);
      pending.current = setTimeout(() => setRefresh((x) => ({ seqNo: r.symbol === symbol ? r.seq_no : null, n: x.n + 1 })), 150);
    }, () => setExecState((n) => n + 1));
    setExecutions(ex);
    ex.start();
    return () => {
      ex.stop();
      setExecutions(null);
    };
  }, [session, symbol]);

  const onPick = useCallback((price: number) => setPicked((p) => ({ price, n: (p?.n ?? 0) + 1 })), []);
  const onPlaced = useCallback((seqNo: number | null) => setRefresh((x) => ({ seqNo, n: x.n + 1 })), []);

  const corner = (
    <div className="corner-tr">
      <span className="tag">{C.simulated}</span>
      <button type="button" className="toggle-btn" onClick={toggle} aria-pressed={show} data-testid="tech-toggle">
        {C.details}
      </button>
    </div>
  );
  if (instruments.error) {
    return <div className="page">{corner}<ErrorNote e={explain(instruments.error)} /></div>;
  }
  const home = list.find((i) => i.listed) ?? list[0];
  if (!param && home) return <Navigate to={`/demo/${home.symbol}`} replace />;
  if (param && list.length && !instrument) {
    return <div className="page">{corner}<p>{C.noSymbol(param)} <Link to="/demo">{C.seeSymbols}</Link></p></div>;
  }
  const tick = instrument?.tick_size ?? "0.01";
  const bestBid = feed?.client.synced ? feed.client.bids()[0]?.[0] ?? null : null;
  const bestAsk = feed?.client.synced ? feed.client.asks()[0]?.[0] ?? null : null;
  const last = feed?.lastPrice ?? null;
  const status = feed?.status ?? "connecting";

  return (
    <div className="page demo">
      {corner}
      <h1 className="sr-only">{C.heading(symbol ?? "")}</h1>
      <div className="ticker">
        <nav className="symbols" aria-label={C.symbols}>
          {list.filter((i) => i.listed).map((i) => {
            const on = i.symbol === symbol;
            return (
              <Link key={i.symbol} to={`/demo/${i.symbol}`} aria-current={on ? "page" : undefined}>
                <MenuArrow />{i.symbol}
              </Link>
            );
          })}
        </nav>
        <div className="last">
          <span className="last-k">{symbol} · {C.last}</span>
          {last !== null
            ? <span className="last-v num" data-testid="last-price">{formatTicks(last, tick)}</span>
            : <span className="last-v num none" data-testid="last-price"><span aria-hidden="true">—</span><span className="sr-only">{C.noLast}</span></span>}
          <span className={status === "live" ? "sr-only" : "conn"} role="status" data-testid="conn-state">{C.state[status]}</span>
        </div>
      </div>
      <div className="demo-grid">
        <Ladder feed={feed} tickSize={tick} onPick={onPick} mine={mine} />
        {instrument && <OrderForm symbol={instrument.symbol} tickSize={tick} bestBid={bestBid} bestAsk={bestAsk}
                                  picked={picked} onPlaced={onPlaced} />}
        <Tape feed={feed} tickSize={tick} />
        {session && symbol && <AccountPanel symbol={symbol} instruments={list} refresh={refresh} onOpenPrices={setMine} />}
      </div>
      {show && <TechDetails feed={feed} executions={executions} state={C.state[status]} />}
    </div>
  );
}
