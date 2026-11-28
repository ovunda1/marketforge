// The order book (M11, M11c): L2 depth from the market feed, the focal point of Demo. Sell
// orders above the spread, buy orders below, each column named Buy or Sell in words as well
// as color. Selecting a price (click, or Enter on it) puts it in the order form; levels with
// your own open orders carry a dot. The table's data-md-seq is the feed position it shows.
import { useMemo } from "react";

import { book as C, market } from "../copy";
import type { Level } from "../lib/bookClient";
import type { MarketFeed } from "../lib/feeds";
import { formatInt, formatTicks } from "../lib/money";
import { Panel } from "./Panel";

const LEVELS = 8;
const ROW = 30; // px, .ladder row height

export function Ladder({ feed, tickSize, onPick, mine }: {
  feed: MarketFeed | null; tickSize: string; onPick: (price: number) => void; mine: Set<number>;
}) {
  const synced = feed?.client.synced ?? false;
  const bids = synced ? feed!.client.bids().slice(0, LEVELS) : [];
  const asks = synced ? feed!.client.asks().slice(0, LEVELS) : [];
  const maxQty = useMemo(() => Math.max(1, ...bids.map((b) => b[1]), ...asks.map((a) => a[1])), [bids, asks]);
  const px = (t: number) => formatTicks(t, tickSize);

  const row = (side: "bid" | "ask", [p, q]: Level) => {
    const cell = (
      <td className={`num qty ${side}`}>
        <span className="bar" style={{ width: `${(q / maxQty) * 100}%` }} aria-hidden="true" />
        <span className="q">{formatInt(q)}</span>
      </td>
    );
    return (
      <tr key={`${side}${p}`} data-testid={`${side}-row`}>
        {side === "bid" ? cell : <td />}
        <th scope="row" className={`num price ${side}`}>
          <button type="button" onClick={() => onPick(p)} aria-label={C.pick(side, px(p), formatInt(q))}>
            {px(p)}<span className="mine" aria-hidden="true">{mine.has(p) ? "•" : ""}</span>
          </button>
        </th>
        {side === "ask" ? cell : <td />}
      </tr>
    );
  };
  const spread = bids[0] && asks[0] ? asks[0][0] - bids[0][0] : null;
  // Space for missing levels, so the spread stays in the middle and the book keeps its height.
  const space = (have: number) => have >= LEVELS ? null : (
    <tr className="spacer" aria-hidden="true"><td colSpan={3} style={{ height: (LEVELS - Math.max(have, 1)) * ROW }} /></tr>);
  return (
    <Panel id="book" className="ladder" title={market.sections.book}>
      <table className="ladder-table" data-md-seq={feed && feed.client.mdSeq >= 0 ? feed.client.mdSeq : ""}>
        <caption className="sr-only">{C.caption}</caption>
        <thead>
          <tr>
            <th scope="col" className="num buy-ink">{C.buy}</th>
            <th scope="col" className="num c">{C.price}</th>
            <th scope="col" className="sell-ink">{C.sell}</th>
          </tr>
        </thead>
        <tbody data-testid="ladder">
          {space(asks.length)}
          {!synced && <tr className="empty-side"><td colSpan={3}>{C.loading}</td></tr>}
          {synced && asks.length === 0 && <tr className="empty-side"><td colSpan={3}>{C.noSellers}</td></tr>}
          {[...asks].reverse().map((a) => row("ask", a))}
          <tr className="spread-row">
            <td colSpan={3}>{C.spread} <span className="num" data-testid="spread">{spread !== null ? px(spread) : "–"}</span></td>
          </tr>
          {bids.map((b) => row("bid", b))}
          {synced && bids.length === 0 && <tr className="empty-side"><td colSpan={3}>{C.noBuyers}</td></tr>}
          {space(bids.length)}
        </tbody>
      </table>
    </Panel>
  );
}
