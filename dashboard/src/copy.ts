// Every sentence the dashboard shows, in one place, so the wording can be changed without
// touching a component. Reject and error messages live in content/rejects.json (a pytest
// checks it against the engine's and gateway's codes) and are re-exported here.
// Functions are templates: they take numbers already formatted (no money math here).
import rejects from "./content/rejects.json";

export { rejects };

export const site = {
  name: "MarketForge",
  author: "Ovunda Aguma",
  skip: "Skip to content",
  nav: { about: "About" },
  home: "MarketForge, back to the menu",
  notAdvice: "Backtests use historical data and are not investment advice.",
  titles: { start: "Start", demo: "Demo", research: "Research", run: "Backtest", about: "About", notFound: "Not found" },
};

export const start = {
  press: "Press start",
  menuLabel: "Menu",
  demo: "Demo",
  research: "Research",
};

export const market = {
  heading: (symbol: string) => `Demo: ${symbol}`,
  symbols: "Symbols",
  simulated: "Simulated",
  noLast: "No trades yet",
  last: "Last",
  noSymbol: (s: string) => `No symbol ${s} here.`,
  seeSymbols: "Back to the market",
  sections: { book: "Order book", order: "Order", tape: "Trades", account: "Your account" },
  details: "Details",
  state: { connecting: "Connecting", live: "Live", resyncing: "Resyncing", reconnecting: "Reconnecting",
           offline: "Offline" },
};

export const book = {
  caption: "Order book: sell orders above the spread, buy orders below",
  buy: "Buy",
  sell: "Sell",
  price: "Price",
  spread: "Spread",
  loading: "Loading…",
  noSellers: "No sellers",
  noBuyers: "No buyers",
  pick: (side: "bid" | "ask", price: string, qty: string) =>
    `${side === "bid" ? "Buy orders" : "Sell orders"} at ${price}, ${qty} shares. Use this price.`,
};

export const tape = {
  caption: "Recent trades, newest first",
  empty: "No trades yet.",
  price: "Price",
  qty: "Qty",
  side: "Side",
  seqNo: "seq_no",
  buy: "Buy",
  sell: "Sell",
};

export const order = {
  side: "Side",
  buy: "Buy",
  sell: "Sell",
  type: "Order type",
  limit: "Limit",
  market: "Market",
  qty: "Quantity",
  price: "Price",
  marketPrice: "Best available",
  steps: (tick: string) => `Steps of ${tick}.`,
  tif: "Time in force",
  tifs: { gtc: "Good till cancelled", day: "Day", ioc: "Immediate or cancel", fok: "Fill or kill" },
  postOnly: "Post-only",
  placing: "Placing…",
  place: (side: "buy" | "sell", symbol: string) => `${side === "buy" ? "Buy" : "Sell"} ${symbol}`,
  needKey: { code: "NO_ACCOUNT", title: "Trading needs an API key",
             message: "This server does not open practice accounts.", fix: "Paste a key under Details." },
};

export const account = {
  tabs: { orders: "Open orders", positions: "Positions" },
  tabsLabel: "Your account",
  cols: { symbol: "Symbol", side: "Side", price: "Price", open: "Open", filled: "Filled", orderId: "Order id",
          cancel: "Cancel", shares: "Shares", last: "Last", pnl: "P&L" },
  buy: "Buy",
  sell: "Sell",
  short: " (short)",
  cancel: "Cancel",
  cancelling: "Cancelling…",
  cancelLabel: (side: string, qty: string, symbol: string, price: string) => `Cancel ${side} ${qty} ${symbol} at ${price}`,
  noOrders: "No open orders.",
  noPositions: "No positions.",
};

export const errorNote = { whatToDo: "What to do:" };

export const tech = {
  title: "Details",
  connection: "Connection",
  epoch: "epoch",
  seqNo: "seq_no",
  mdSeq: "md_seq",
  rtt: "Round trip",
  ms: (v: string) => `${v} ms`,
  ws: "WebSocket",
  messages: "Messages",
  lastMessage: "Last message",
  ago: (s: string) => `${s} s ago`,
  gaps: "Gaps detected",
  resnapshots: "Resnapshots",
  reconnects: "Reconnects",
  closeCode: "Last close code",
  executions: "Executions feed",
  subscribed: "subscribed",
  connecting: "connecting",
  noAccount: "no account",
  account: "Account",
  accountValue: (id: number, practice: boolean) => `${id} · ${practice ? "practice" : "key"}`,
  keyForm: "Use an API key",
  keyLabel: "API key",
  useKey: "Use key",
  caption: "Recent requests to the gateway",
  cols: { request: "Request", status: "Status", ms: "ms", worker: "Worker", id: "Request id" },
};

export const about = {
  title: "About",
  text: "MarketForge is a stock exchange and a research backtester, written from scratch by Ovunda Aguma: an order " +
    "book in C++20, Python research tools, and the services and site around them. The market here is simulated.",
  code: "Code on GitHub",
};

// --- Messages built by lib/ (the logic stays there; the words live here) ------------------

export const inputErrors = {
  enterPrice: "Enter a price.",
  priceFormat: "Use digits with an optional decimal point, like 42.15.",
  pricePositive: "The price must be greater than zero.",
  offGrid: (tick: string, options: string[]) => `Prices move in steps of ${tick}. Try ${options.join(" or ")}.`,
  priceMax: (max: string) => `The highest price accepted is ${max}.`,
  enterQty: "Enter a quantity.",
  qtyFormat: "Use a whole number of shares, like 10.",
  qtyPositive: "The quantity must be at least 1.",
  qtyMax: (max: string) => `The largest quantity accepted is ${max}.`,
};

// The sentence under the order form. `head` is the first sentence, built by limitHead/marketHead.
export const orderSummary = {
  needQty: "Enter a quantity to see what this order will do.",
  needPrice: "Enter a price to see what this order will do.",
  verb: { buy: "Buy", sell: "Sell" },
  shares: (q: string, one: boolean) => `${q} ${one ? "share" : "shares"}`,
  marketHead: (verb: string, shares: string, symbol: string) =>
    `${verb} ${shares} of ${symbol} at the best prices available now.`,
  marketNobody: (head: string, buy: boolean) =>
    `${head} There are no ${buy ? "sellers" : "buyers"} right now, so the exchange would reject it.`,
  marketFrom: (head: string, price: string) =>
    `${head} Starting at ${price}; whatever can't fill immediately is cancelled, nothing waits in the book.`,
  limitHead: (verb: string, shares: string, symbol: string, buy: boolean, price: string) =>
    `${verb} ${shares} of ${symbol} ${buy ? `at ${price} or less` : `at ${price} or more`}.`,
  until: { gtc: "until you cancel it", day: "until you cancel it or the session closes" },
  postCross: (head: string, buy: boolean, other: string) =>
    `${head} Post-only: at this price it would trade with the ${buy ? "seller at" : "buyer at"} ${other} straight ` +
    `away, so the exchange would reject it. Move the price ${buy ? "below" : "above"} ${other}.`,
  postRest: (head: string, until: string) =>
    `${head} Post-only: it only adds to the book, never trades on arrival, and waits ${until}.`,
  crossNow: (buy: boolean, other: string) =>
    `${buy ? "Sellers are offering" : "Buyers are bidding"} ${other}, so it should start filling right away`,
  crossFok: (head: string, now: string, shares: string) =>
    `${head} ${now}, but only if all ${shares} can fill at once; otherwise nothing trades.`,
  crossIoc: (head: string, now: string) => `${head} ${now}; anything not filled immediately is cancelled.`,
  crossRest: (head: string, now: string, until: string) => `${head} ${now}; anything left waits in the book ${until}.`,
  nobody: (buy: boolean) => `There are no ${buy ? "sellers" : "buyers"} right now`,
  best: (buy: boolean, other: string) => `The best ${buy ? "offer is" : "bid is"} ${other}`,
  rest: (head: string, nobody: string, until: string, buy: boolean) =>
    `${head} ${nobody}, so it won't fill yet: it waits in the book ${until}, or until ` +
    `${buy ? "a seller comes down" : "a buyer comes up"} to your price.`,
  noRest: (head: string, nobody: string, fok: boolean) =>
    `${head} ${nobody}, so it would ${fok ? "be rejected" : "be cancelled"} without trading.`,
};

// What happened to a placed order.
export const orderResult = {
  did: { buy: "Bought", sell: "Sold" },
  ref: (id: number) => `order #${id}`,
  fill: (qty: string, price: string) => `${qty} at ${price}`,
  filledTitle: "Filled",
  filled: (did: string, qty: string, symbol: string, at: string) => `${did} ${qty} ${symbol}: ${at}.`,
  partTitle: "Partly filled",
  part: (did: string, qty: string, symbol: string, at: string, left: string, price: string, ref: string) =>
    `${did} ${qty} ${symbol} now (${at}); the other ${left} wait in the book at ${price} (${ref}).`,
  openTitle: "In the book",
  open: (side: string, qty: string, symbol: string, price: string, ref: string) =>
    `Your order to ${side} ${qty} ${symbol} at ${price} is waiting in the book (${ref}).`,
  cancelledAfter: (did: string, qty: string, symbol: string, at: string) => `${did} ${qty} ${symbol} (${at}). `,
  nothingTraded: "Nothing traded. ",
  other: (ref: string, status: string) => `${ref}: ${status}.`,
};

// Errors that do not come from rejects.json.
export const fallbackErrors = {
  clientTitle: "Something went wrong",
  clientFix: "Check your connection and try again.",
  cancelledTitle: "Cancelled",
  cancelled: (reason: string) => `Cancelled (${reason}).`,
  unsafeInteger: (path: string, value: string) => `integer beyond 2**53 - 1 at ${path} (would be rounded to ${value})`,
};

// The first sentence of every backtest result.
export const runSummary = {
  noNumbers: "This run has no performance numbers yet.",
  returned: (p: string) => `returned ${p} a year`,
  lost: (p: string) => `lost ${p} a year`,
  head: (did: string, grossReturn: string | null, sharpe: string, grossSharpe: string | null) =>
    `After costs, this strategy ${did}${grossReturn !== null ? ` (${grossReturn} before costs)` : ""} with a Sharpe ` +
    `ratio of ${sharpe}${grossSharpe !== null ? ` (${grossSharpe} before costs)` : ""}.`,
  noDsr: (head: string) => `${head} Its statistical significance could not be assessed.`,
  tried: (n: number) => `${n} parameter combination${n === 1 ? "" : "s"} tried`,
  significant: (head: string, tried: string, dsr: string, threshold: number) =>
    `${head} That is statistically significant even allowing for the ${tried} (deflated Sharpe ratio ${dsr}, at ` +
    `least ${threshold} needed).`,
  notSignificant: (head: string, tried: string, dsr: string, threshold: number) =>
    `${head} That is not statistically significant: allowing for the ${tried}, the deflated Sharpe ratio is ${dsr}, ` +
    `below the ${threshold} needed, so it could well be luck.`,
};

// --- Research ----------------------------------------------------------------------------

export const strategies: Record<string, string> = {
  tsmom: "Time-series momentum", xsmom: "Cross-sectional momentum", obmom: "Order-book momentum",
};

export const research = {
  title: "Research",
  showcase: "Showcase",
  server: "On this server",
  sharpe: "Sharpe",
  significant: "Significant",
  notSignificant: "Not significant",
  backtest: "Backtest",
  status: { queued: "Queued", running: "Running", failed: "Failed" } as Record<string, string>,
  loading: "Loading…",
};

export const run = {
  outOfSample: "out of sample",
  tickers: "Tickers (historical data)",
  symbols: "Symbols",
  costsOff: "costs off",
  loading: "Loading…",
  back: "Research",
  stages: { queued: "Waiting for a worker…", running: "Running…", validated: "Running…", data_loaded: "Running…",
            simulated: "Writing the results…", written: "Writing the results…" } as Record<string, string>,
  failed: "This run failed.",
  equity: "Cumulative return",
  equityChart: "Cumulative return over the starting capital, before and after costs",
  gross: "Before costs",
  net: "After costs",
  drawdown: "Drawdown",
  drawdownChart: "Drawdown from the previous peak, after costs",
  drawdownNet: "Drawdown",
  grossNet: "Gross vs net",
  grossNetCaption: "Performance before (gross) and after (net) costs",
  metric: "Metric",
  grossCol: "Gross",
  netCol: "Net",
  rows: { annual_return: "Annual return", volatility: "Volatility", sharpe: "Sharpe ratio",
          sortino: "Sortino ratio", max_drawdown: "Max drawdown", calmar: "Calmar ratio", daily_hit_rate: "Days up",
          total_return: "Total return", dsr: "Deflated Sharpe ratio" } as Record<string, string>,
  tearsheet: "Full tearsheet",
};

export const charts = {
  tooShort: "Not enough data to draw.",
  keys: (title: string) => `${title}. Use the left and right arrow keys to read values; the table below lists them by year.`,
  table: "Table",
  atYearEnd: (title: string) => `${title}, at each year end`,
  date: "Date",
};

// --- Other pages --------------------------------------------------------------------------

export const notFound = {
  title: "Not found",
  text: "There is no page at this address.",
  home: "Back to the menu",
};
