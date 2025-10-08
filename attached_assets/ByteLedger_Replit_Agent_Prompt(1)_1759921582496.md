# ByteLedger — Replit Agent Build Prompt

You are the lead engineer. Build **ByteLedger**, a **client-side, privacy-first crypto capital-gains calculator for Ethereum** with a **Vue 3 + Vite** frontend. The app ingests transactions via **(a) Etherscan API using a wallet address or MetaMask-detected address** and **(b) CSV uploads**, then computes **capital gains using FIFO** in **GBP**, grouped by **UK tax years** (6 April → 5 April), and exports **downloadable CSV reports**. All calculations happen **entirely in the browser**. The only server components are:
- **Stripe Checkout** (to gate pro features: export and advanced reporting).
- **Netlify serverless functions** for Stripe webhook validation and issuing an **unlock token**. **No user transaction data leaves the browser**.

## 0) Non-negotiable goals
- **Privacy**: All user data (addresses, CSVs, computed results) stored locally in the browser (IndexedDB preferred; localStorage acceptable for small settings only).
- **Accuracy**: Deterministic **FIFO** basis matching (acquisitions ↔ disposals) with fees and gas handled correctly; GBP conversions via historical rates.
- **UK tax years**: Use Europe/London timezone. Split results by tax year boundaries (**6 April – 5 April**).
- **Performance**: Handle **≥ 50,000 Ethereum transactions** without freezing the UI. Use workers where needed.
- **Quality**: TypeScript, unit tests on the calculation engine, clean architecture, production-ready UI.

## 1) Tech stack & project setup
- **Frontend**: Vite + **Vue 3** + **TypeScript**, **Vue Router**, **Pinia** (state), **Tailwind CSS** (styling). ESLint + Prettier configured.
- **Parsing**: **Papa Parse** for CSV.  
- **Data**: **IndexedDB** via idb.  
- **Pricing**: Historical prices via **CoinGecko** (no key) with caching; also support CryptoCompare via API key if provided. Convert to GBP; if price is only in USD, use historical FX USD→GBP (e.g., exchangerate.host or other free endpoint) with caching. Allow manual rate override per transaction.
- **UI Aesthetic**: “**Legal-paper**” look (cream background, subtle ruled lines, generous margins, small caps headings, print-friendly). Accent brand color **#29bdad**. Serif body font + mono for figures. Add a discreet watermark-style folio in print views.
- **Payments**: **Stripe Checkout** (public key in client) and **Netlify Functions** (holds Stripe secret, verifies sessions, returns short-lived signed unlock token/JWT). Client stores only the token; do not send transaction data to the server.

Create repo with:
```
/src
  /components
  /views
  /stores
  /lib (calc engine, pricing, csv, etherscan, taxonomy)
  /workers
  /styles
/tests (vitest)
/public
/netlify/functions (stripeWebhook.ts, createCheckoutSession.ts, verifySession.ts)
```
Add `.env.example` with:
- `VITE_ETHERSCAN_API_KEY=`
- `VITE_STRIPE_PUBLISHABLE_KEY=`
- `VITE_STRIPE_PRICE_ID=` (one-time or subscription)
- `VITE_NETLIFY_FUNCTIONS_BASE_URL=`
- `VITE_CRYPTOCOMPARE_API_KEY=` (optional)

## 2) Core user journeys & views
1. **Landing / About**
   - One-liner, privacy promise (“calculations in your browser”), “Connect Wallet” and “Upload CSV” calls to action.
   - Link to GitHub/Docs and disclaimer (not tax advice).

2. **Import**
   - **Wallet import**: Input Ethereum address or “Connect MetaMask”. Fetch via Etherscan:
     - Normal txs (`txlist`)
     - Internal txs (`txlistinternal`)
     - ERC-20 transfers (`tokentx`)
     - (Optional future) ERC-721/1155: ignore for v1 or label as “NFT (excluded)”.
   - **CSV import**: Drag-and-drop. Support:
     - Etherscan CSV exports (auto-detect headers)
     - ByteLedger’s own exported CSV (perfect round-trip)
     - Generic CSV with a **field-mapping UI** (date/time, tx hash, from, to, token, amount, fee, direction, notes)
   - Deduplicate by tx hash + log index; merge data from multiple feeds.
   - Persist raw imports to IndexedDB. Show import summary.

3. **Transactions Ledger**
   - Tabular, virtualized list (for 50k+ rows).
   - Columns: Date (local), Type (Buy/Sell/Swap/Transfer/Income), Asset, Qty ±, Fee (asset), Fee in GBP, Counterparty/DEX, Hash (link to Etherscan), Notes.
   - **Classifier** rules:
     - ETH sent with recipient a known DEX/router + received ERC-20 = **Swap**.
     - ERC-20 in with ETH gas only = likely **Buy** (acquisition).
     - ERC-20 out (or ETH out) to external non-self address = **Disposal**.
     - Self-transfer (between user’s own addresses) = **Transfer** (no gain).
     - Gas (ETH) is **cost** attached to the operation; include in basis for acquisitions or reduce proceeds for disposals (see below).
     - Airdrops/claims = **Income** with zero or user-set cost basis.
   - Allow manual recategorization + notes.

4. **Gains Calculator (FIFO, GBP)**
   - **Algorithm**:
     - Maintain per-asset FIFO queues of **lots**: `{acquiredAt, qty, unitCostGBP, totalCostGBP, feeGBP}`.
     - **Acquisitions** push lots (include fees/gas in **cost basis**).
     - **Disposals** pop from FIFO:
       - Proceeds = qty * **disposal price GBP** (from historical price at block time ± user override).
       - Reduce proceeds by **disposal-side fees/gas (GBP)**.
       - Gain/Loss = Proceeds – AllocatedCost (pro-rata from popped lots).
     - **Swaps** are two legs: disposal of asset A + acquisition of asset B. Price the acquisition by the swap’s implied value; fetch GBP if needed.
     - **Transfers** between user addresses: no gain; move lot history if same asset (treat as internal).
     - **Rounding**: Keep internal precision (e.g., 1e-12). Round monetary outputs to **2 dp** only at presentation/export.
   - **GBP Pricing**:
     - Primary: historical daily/hourly close nearest to tx timestamp; interpolate if within same day; cache aggressively.
     - Show price source + allow per-tx override.
   - **Tax year grouping**:
     - Use Europe/London; split reports **6 Apr – 5 Apr**.
     - Per year: totals by asset and overall: `Proceeds, Allowable Costs, Gains, Losses, Net Gain/Loss`.
     - User-configurable **Annual Exempt Amount** and **income-band CGT rates** (we do **not** compute personal taxes—only capital gains figures).
   - **Out-of-scope for v1** (but structure code to allow later):
     - HMRC share pooling (Section 104), same-day & 30-day rules.
     - Derivatives, margin/futures, options.
     - Cross-chain bridges; L2 → L1 mapping.

5. **Reports & Export (Pro-gated)**
   - **CSV exports**:
     - **Full Transactions (normalized)**.
     - **Matched Lots** (each disposal row with linked acquisition lots).
     - **Tax Year Summary** (per year + asset breakdown).
   - Export after **Stripe Checkout** success; the Netlify function returns a signed JWT unlock token; store token locally; verify token before enabling export.
   - Print-friendly PDF via browser print styles (no server PDF generation).

6. **Settings**
   - Wallet addresses list; default currency **GBP** (fixed).
   - Price providers (CoinGecko default), FX fallback.
   - Annual exempt amount, income band thresholds (user-editable numbers).
   - Data management: **Export/Import app snapshot** (JSON); **Clear all data**.
   - Theme: light by default; ensure accessible contrast.

## 3) Etherscan integration
- Inputs: address and (optional) start/end block or date.
- Handle pagination & rate limits (exponential backoff; status messaging).
- Normalize outputs to a unified internal `NormalizedTx` model:
  ```
  {
    txHash, logIndex?, timestamp, blockNumber,
    from, to,
    type: 'eth' | 'erc20' | 'internal',
    assetSymbol, assetAddress?, decimals,
    amount,
    gasUsed, gasPrice, gasFeeEth,
    dexHint?, direction: 'in' | 'out' | 'self',
    raw: {...}
  }
  ```
- Self-address detection: maintain user addresses set (connected MetaMask + manually added).

## 4) Calculation engine (separable library)
- Put in `/src/lib/calc` with pure functions and full TypeScript types.
- Public API:
  - `normalizeImportedData(...)`
  - `classifyTransactions(...)`
  - `decorateWithPrices(..., priceProvider)`
  - `computeFifoGains(normalizedTxs, options)` → `{ lots, disposals, summariesByTaxYear }`
- Provide **unit tests** (vitest) for:
  - Simple buy→sell.
  - Multiple acquisitions then partial disposal (spans lots).
  - Swaps (two-leg).
  - Self-transfer (no gain).
  - Gas & fees treatment both on buy and sell.
  - Missing price with user override.
  - Large dataset (10k+) performance (use fake data).

## 5) Pricing subsystem
- **Price cache** in IndexedDB: key on `{assetAddress|symbol, dateHourUTC}` and `{USDGBP, date}`.
- Resolution: start with **daily**; if tx time ±12h ambiguity matters, allow **hourly** when available.
- On first need, fetch & cache; subsequent runs are offline.
- Allow **manual price edit** per transaction; mark edited entries.

## 6) CSV import/export formats
- **Import**: Auto-detect Etherscan CSV (typical columns: `Txn Hash, Method, Block, Age, From, To, Value, Txn Fee, ...` and ERC-20 `Token, Token Symbol, Token Value` etc.). Provide mapping UI for unknown formats.
- **Export**:
  - `transactions.csv` (normalized): `date, type, asset, qty, fee_asset, fee_qty, price_gbp, proceeds_gbp, cost_gbp, notes, tx_hash`.
  - `matched_lots.csv`: one row per disposal-lot match with `disposal_hash, asset, qty_matched, acq_date, acq_unit_cost_gbp, allocated_cost_gbp, proceeds_gbp, gain_loss_gbp`.
  - `tax_year_summary.csv`: `tax_year, proceeds_gbp, allowable_costs_gbp, gains_gbp, losses_gbp, net_gbp` plus per-asset section.

## 7) UX details
- **Legal-paper theme**: cream paper (#fffaf0/#fcf7e8), faint ruled lines in background, subtle drop-shadow cards, serif headings, code-style numerals for figures.
- **Massive tables**: Use a virtual scroller. Column filtering & quick search.
- **Status toasts** for long operations (importing, fetching, pricing).
- **Auditability**: Clicking any disposal shows the exact matched acquisition lots and calculations.
- **Accessibility**: WCAG AA, keyboard nav, aria-labels; focus rings.

## 8) Gating & serverless flow
- **Free**: Import, classify, compute, on-screen summaries.
- **Pro**: CSV export + advanced breakdowns. Flow:
  1) User clicks “Unlock Export”.
  2) Client calls Netlify function `createCheckoutSession` (Stripe price id).
  3) On success, Stripe redirects back; client calls `verifySession` → Netlify verifies server-side and returns **signed JWT** (`{ sub: walletOrUser, scope: 'export', exp }`).
  4) Client stores token and enables export until expiry. No user tx data is sent.

## 9) Settings & persistence
- Use Pinia stores persisted to IndexedDB for: addresses, tx datasets, price cache, overrides, unlock token, preferences.
- Provide **Import/Export Snapshot** (single JSON) so users can back up their data.

## 10) Security & privacy
- Never transmit user transactions to our servers.
- Netlify functions hold only Stripe secrets; store nothing about user portfolios.
- CSP headers via meta tags; do not use dangerous eval.
- Licenses: MIT for code; make clear that ByteLedger provides calculations only, not tax advice.

## 11) Performance
- Use Web Workers for CPU-heavy steps (classification, FIFO matching, CSV parsing).
- Batch price fetches; debounce; show progress bars.
- Target <3s initial load; <200ms interactions on 10k-row tables.

## 12) Testing & sample data
- Provide a **sample dataset** (JSON + CSV) covering: buys, sells, swaps, internal transfers, airdrops, high gas.
- Add unit tests for FIFO matching, price conversion, tax-year grouping, rounding, and snapshot import/export.

## 13) Developer ergonomics
- Comprehensive **README** with setup, env vars, development, build, and deploy steps (Replit + Netlify).
- `scripts`: `dev`, `build`, `test`, `lint`, `format`.
- CI (optional): run vitest + lint on push.

## 14) Delivery checklist (acceptance criteria)
- ✅ Runs locally in Replit with sample data.
- ✅ Can import via address (Etherscan) and via CSV; dedupes correctly.
- ✅ Ledger shows transactions with accurate categories (editable).
- ✅ FIFO calculator produces correct matched-lot breakdown; price sources logged; fees handled.
- ✅ Reports view shows **per UK tax year** summaries (Europe/London).
- ✅ **Stripe-gated** CSV exports work end-to-end using Netlify functions & signed JWT (test keys).
- ✅ Data persists in IndexedDB; snapshot export/import works.
- ✅ UI matches legal-paper theme, print-friendly, accessible.
- ✅ Code is TypeScript, modular, with unit tests for the calc engine.
- ✅ No server receives user transaction data (except Stripe session metadata without portfolio contents).

---

Now scaffold and implement the app accordingly. If any ambiguity arises, choose the option that keeps all calculations **client-side**, preserves **privacy**, and keeps the UI **fast and auditable**.
