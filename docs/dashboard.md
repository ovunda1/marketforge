# Dashboard (M11, M11b, M11c)

The web UI of the compose stack: <http://127.0.0.1:8080> after `make up`. React 18 and
TypeScript (strict), built by Vite into a static site that nginx serves (`deploy/
dashboard.Dockerfile`, `deploy/nginx.conf`); nginx also proxies `/api/*` (prefix
stripped) and `/ws/*` to the gateway, so the site and the API share one origin. The
original design and its reasons are in `docs/learning/m11.md`; the current "arcade
terminal" redesign (M11c, which replaced M11b's Swiss look) in `docs/learning/m11c.md`.

```sh
make up                 # the stack, dashboard included
make test-dashboard     # tsc + Vitest (unit tests, including the shared fixtures)
make e2e                # Playwright (headless Chromium) on a fresh test stack; KEEP=1 keeps it
cd dashboard && npm run dev   # Vite on :5173, proxying to a running gateway (MF_API_URL)
```

## Pages

| Route | What | Data |
| --- | --- | --- |
| `/` | Start screen: the wordmark types out (once per session), PRESS START, then a two-item menu (Demo, Research) | static |
| `/demo`, `/demo/:symbol` | the live market: symbol switcher and last price, order book, order form, trades, your orders and positions; epoch, `seq_no` and latency behind Details | `/ws/marketdata`, `/ws/executions`, REST |
| `/research` | the showcase runs first, then every run on this server | `GET /backtests` |
| `/research/:id` | one run: summary sentence, progress, equity curve, drawdown, costs, gross vs net | `GET /backtests/{id}`, `/ws/backtests/{id}` |
| `/about` | one paragraph and a link to the code (the corner link on every other page) | static |

The Overview, How it works, the tour, the Glossary, the term tooltips and the backtest form
were removed in M11c (an end-to-end test checks the old routes are gone). The engineering
numbers the Overview showed belong in the README.

The Demo page carries a small SIMULATED tag; its symbols are all fictional (ACME, GLOBEX,
INITECH). The switcher lists only instruments marked `listed: true` in
`deploy/config/instruments*.yaml` (`GET /instruments` returns the flag); SMOKE and the test
stack's per-suite symbols trade the same and open by URL only. Real tickers appear only on
Research pages, named as historical data, with "Backtests use historical data and are not
investment advice."

## Live market

- `MarketFeed` (`src/lib/feeds.ts`) runs `/ws/marketdata/{symbol}` through `BookClient`
  (`src/lib/bookClient.ts`), a line-for-line port of `services/client.py`. A gap in
  `md_seq` or a new epoch (the matcher restarted) closes the socket and opens a new one,
  which starts with a snapshot; after `resnapshot` the server sends the snapshot by itself;
  a dropped connection reconnects with backoff. Renders are batched to one per frame.
- Details (`src/components/TechDetails.tsx`) shows the connection state, epoch, the
  journal's `seq_no`, `md_seq`, the round trip of `{"type": "ping"}`, the feed's counters
  and close codes, the account, a field for an existing API key and the last requests
  (status, latency, API worker, request id).
- Orders: `POST /orders` with a fresh `client_order_id`; the result is a sentence
  (`src/lib/orderSummary.ts`). Open orders and positions refresh after each order and on
  every execution report, reading with `min_seq_no` so the projection has caught up.

## Prices: text to ticks

`src/lib/money.ts`, the twin of `services/common/money.py`. Input must be digits with an
optional fraction (`^[0-9]+(\.[0-9]+)?$`). The text and the tick size are both scaled to
`BigInt` integers with the same number of decimals; the price must be an exact multiple of
the tick, or the error names the two nearest valid prices ("Try 41.99 or 42.00"). The
result must be positive and at most 10^9 ticks (the gateway's bound). Formatting
multiplies ticks by the tick's digits and inserts the point as text; it accepts decimal
strings for money beyond 2^53. No `parseFloat`, `toFixed` or float arithmetic touches a
price (a source test checks). Both implementations run `tests/fixtures/ticks/cases.json`.

## Big integers

Every response is parsed by `parseJson` (`src/lib/json.ts`), which throws
`UnsafeIntegerError` on any integer beyond 2^53 - 1 instead of letting it round. The
gateway sends money aggregates and nanosecond timestamps as strings and refuses to send an
unsafe integer at all (docs/services.md). A source test forbids `Response.json()`.

## Accounts and keys

The first order on Demo opens a practice account silently (`POST /practice-accounts`, demo
mode only) and keeps the key in memory and `sessionStorage` (`mf.session`): it survives a
reload, not closing the tab, and is not shared with other tabs. Never `localStorage` (a
source test and an end-to-end test check). A 401 forgets the key. A key pasted under
Details is checked with `GET /accounts/me`. The start screen's "intro seen" flag is also
per session (`mf.intro.seen`).

## Backtests

The dashboard no longer has a form; runs are queued through the API (`POST /backtests`),
which still validates them with `services/common/backtest_form.py` against
`tests/fixtures/backtest_form/cases.json`, and practice accounts may have two queued or
running. A run page leads with one sentence (`src/lib/runSummary.ts`) that says, from the
deflated Sharpe ratio, whether the result is statistically significant (at least 0.95) or
could well be luck.

Charts are hand-written SVG (`src/components/Charts.tsx`), the one place the arcade look
steps aside: plain sans-serif axes, a faint grid, a legend plus end labels for two series,
a crosshair readout on hover and on the arrow keys, and a data table under each chart. Net
is the solid blue line, gross the quieter dashed one. The SVG is drawn at its measured
width, so its text keeps its size on a phone.

## Design and words (M11c)

- Arcade terminal: pure black, a 2 px dim green dotted border 16 px inside the viewport
  (`src/components/ScreenBorder.tsx`, an SVG rect so the dots are square; it marches
  slowly). All text one soft blue (`#6ea8ff`, a quieter `#4a7fcc` for secondary text),
  green `#3ddc84` buy, red `#ff5c5c` sell; Buy and Sell always carry the word. No other
  colors, glow, gradients, shadows or scanlines. Tokens are on `:root` in
  `src/styles/app.css`; `src/lib/contrast.test.ts` checks every text token is AA on black
  and that no color appears outside the tokens.
- Fonts (self-hosted through `@fontsource`): Press Start 2P only for the MARKETFORGE
  wordmark (start screen and corner; a test checks no other rule uses it); Geist for UI
  text, menu items and buttons (uppercase, 0.12em spacing); Geist Mono for every number.
- Motion: fades of 200–300 ms; PRESS START pulses three times and then holds still (WCAG
  2.2.2). `prefers-reduced-motion` turns off typing, blinking and the marching border.
- Every user-visible sentence is in `src/copy.ts` (reject messages stay in
  `src/content/rejects.json`, re-exported there). `src/lib/copy.test.ts` walks every other
  source file's syntax tree and fails on JSX text, on readable attributes (aria-label,
  title, placeholder, alt) and on any phrase in a string literal.

## Accessibility

Buy and sell always carry the word, never color alone; the side toggle and the segmented
controls are real radio buttons (arrow keys work); the start menu moves with the arrows,
Home/End and Tab, and Enter picks; any key while the wordmark types skips to PRESS START;
the focus ring is a 2 px dotted blue outline; the account tabs follow the tab pattern. Axe
(WCAG 2.1 A/AA, serious and critical) runs on every page at desktop and phone width
(375 px, no sideways scroll) in the end-to-end suite.

## Tests

| Suite | What |
| --- | --- |
| Vitest (`src/lib/*.test.ts`) | the book client and money parser against the shared fixtures; the order sentence; reject messages; the run summary; key storage; the intro timing and menu keys; source rules; token contrast and fonts; copy location |
| pytest | the same fixtures for the Python side (`tests/services/test_client_fixtures.py`, `test_backtest_form.py`); the gateway's M11 behavior (`test_dashboard_api.py`); content, including which symbols are listed (`test_dashboard_content.py`) |
| Playwright (`dashboard/e2e/`) | the start screen (typing once per session, skip, menu keys, reduced motion, even letter spacing, phone); the frame on every page (black, border, wordmark home, About corner, axe, phone width); removed pages gone; book vs `GET /book`; a matcher restart; trading end to end with a silent practice account; reject messages; keyboard-only trading; Details; Research list and runs; the docs' Authorize button. Screenshots: `dashboard/test-results/screenshots/` |
