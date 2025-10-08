# ByteLedger - Privacy-First Crypto Tax Calculator

## Overview

ByteLedger is a client-side, privacy-first cryptocurrency capital gains calculator designed specifically for Ethereum transactions. The application calculates capital gains using either HMRC-compliant methodology (default) or simple FIFO (First-In-First-Out), and groups results by UK tax years (April 6 - April 5). All transaction processing and calculations happen entirely in the browser, with no user data transmitted to external servers.

The application supports transaction imports via Etherscan API and CSV uploads, historical price lookups for GBP conversions, and comprehensive tax reporting features with optional paid export functionality.

**Calculation Methods:**
- **HMRC Compliant** (default): Implements UK tax rules with same-day matching, bed-and-breakfast (30-day) rule, and Section 104 pooling
- **Simple FIFO**: Basic first-in-first-out matching for comparison or jurisdictions without special rules

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Technology Stack:**
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite for fast development and optimized production builds
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack Query (React Query) for server state and data fetching
- **UI Framework**: Shadcn/ui components built on Radix UI primitives
- **Styling**: Tailwind CSS with custom design system inspired by legal/financial documents

**Design Philosophy:**
The UI follows a "legal-paper" aesthetic with cream backgrounds, subtle ruled lines, and generous margins. The design uses serif fonts for headings (Libre Baskerville), sans-serif for body text (Inter), and monospace for numerical data (JetBrains Mono) to ensure professional presentation and data clarity.

**Key Pages:**
- **Landing**: Marketing page with privacy promises and feature highlights
- **Import**: Transaction import via Etherscan API or CSV upload
- **Ledger**: Transaction browsing, filtering, and classification management
- **Calculator**: FIFO gain calculation engine with tax year summaries
- **Reports**: Export functionality (CSV downloads for transactions, matched lots, and tax summaries)
- **Settings**: User preferences, wallet addresses, calculation method selection, tax rates, and data management

### Data Layer & Privacy Architecture

**Client-Side Storage:**
All user data is stored locally using IndexedDB via the `idb` library. No transaction data, wallet addresses, or calculation results are transmitted to external servers.

**Database Schema:**
- `transactions`: Normalized transaction records with classification and pricing
- `lots`: FIFO acquisition lots tracking remaining quantities
- `disposals`: Disposal events with matched acquisition lots
- `taxYearSummaries`: Aggregated gains/losses by UK tax year
- `priceCache`: Historical price data cache (GBP conversions)
- `importSources`: Metadata about data imports
- `settings`: User preferences and configuration

**Data Flow:**
1. Import transactions from Etherscan or CSV
2. Normalize and deduplicate transactions
3. Classify transactions (buy/sell/swap/transfer/income)
4. Fetch historical prices and cache locally
5. Calculate FIFO gains with lot matching
6. Generate tax year summaries

### Transaction Processing Engine

**Classification System:**
Transactions are automatically classified based on patterns:
- **Buy**: Incoming tokens or ETH purchases
- **Sell**: Outgoing tokens for fiat/stablecoins
- **Swap**: DEX interactions (detected via known router addresses)
- **Transfer**: Movements between user's own wallets
- **Income**: Airdrops, mining rewards, staking

DEX detection uses known router addresses for Uniswap, SushiSwap, 1inch, etc.

**Calculation Engines:**

The application supports two calculation methodologies selectable in Settings:

**1. HMRC Compliant Method (Default):**
- Implements UK tax legislation (TCGA 1992 s104-110)
- Same-day matching: Disposals matched with acquisitions on the same day first
- Bed-and-breakfast rule: Disposals matched with acquisitions within next 30 days
- Section 104 pooling: Remaining acquisitions pooled with average cost basis
- Processes transactions chronologically
- Handles partial lot consumption
- Calculates cost basis in GBP
- Groups results by UK tax years (April 6 - April 5)
- Properly accounts for gas fees in ETH

**2. Simple FIFO Method:**
- Maintains separate FIFO queues per asset
- Processes transactions chronologically
- Matches disposals against oldest acquisitions
- Handles partial lot consumption
- Calculates cost basis in GBP
- Groups results by UK tax years (April 6 - April 5)
- Properly accounts for gas fees in ETH

### External Dependencies

**Blockchain Data:**
- **Etherscan API**: Fetches normal transactions, internal transactions, and ERC-20 token transfers
- Requires API key (configured via `VITE_ETHERSCAN_API_KEY`)
- No data is stored on Etherscan; only fetched for import

**Price Data:**
- **CoinGecko API**: Primary price provider for historical GBP prices (no API key required)
- **CryptoCompare** (optional): Alternative price provider with API key
- Prices cached locally in IndexedDB to minimize API calls
- Supports USD→GBP conversion for assets without direct GBP pricing

**Payment Processing (Optional):**
- **Stripe**: One-time payment for export feature unlock (£9.99)
- Payment intent created via `/api/create-payment-intent` endpoint
- Payment verification via `/api/verify-payment` endpoint
- Unlock tokens stored locally in browser
- Application runs fully without Stripe configuration

**CSV Parsing:**
- **Papa Parse**: CSV file parsing for transaction imports
- Supports both Etherscan export format and ERC-20 token transfer format
- Auto-detection of CSV format based on headers

### Backend Services

**Minimal Express Server:**
The server is intentionally minimal, serving only:
- Static file hosting for the built React application
- Stripe payment endpoints (optional, app works without it)
- No database on server side
- No session management or authentication required

**Payment Flow:**
1. Client requests payment intent from `/api/create-payment-intent`
2. Stripe Checkout handled entirely client-side
3. Payment verification via `/api/verify-payment` returns unlock token
4. Token stored in browser's IndexedDB settings
5. Export features gated by valid unlock token

### Tax Calculation Specifics

**UK Tax Year Handling:**
- Uses Europe/London timezone for date calculations
- Tax year boundaries: April 6 00:00:00 to April 5 23:59:59
- Transactions grouped by tax year for reporting
- Configurable annual exempt amount (default £3,000)
- Configurable CGT rates (basic 10%, higher 20%)

**FIFO Methodology:**
- Strict chronological ordering by timestamp
- Same-day rule: Acquisitions and disposals on same day matched first
- Section 104 holding for each asset
- Proper handling of partial disposals
- Gas fees included in cost basis calculations

### Recent Changes

**October 2025:**
- Added dual calculation method support (FIFO vs HMRC-compliant)
- Implemented HMRC engine with same-day matching, 30-day bed-and-breakfast rule, and Section 104 pooling
- Fixed critical HMRC engine bug: partial acquisition matching now correctly tracks remaining quantities and costs
- Added calculation method selector in Settings > Tax tab
- Fixed gas fee allocation to prevent double-counting in partial matches
- Updated documentation to reflect dual methodology support

### Build & Deployment

**Development:**
- `npm run dev`: Runs Vite dev server with HMR
- `npm run check`: TypeScript type checking

**Production:**
- `npm run build`: Vite builds client, esbuild bundles server
- `npm start`: Runs production Express server
- Client bundle output to `dist/public`
- Server bundle output to `dist/index.js`

**Environment Variables Required:**
- `VITE_ETHERSCAN_API_KEY`: For blockchain data imports
- `VITE_STRIPE_PUBLIC_KEY`: For payment processing (optional)
- `STRIPE_SECRET_KEY`: Server-side Stripe key (optional)
- `VITE_CRYPTOCOMPARE_API_KEY`: Alternative price provider (optional)