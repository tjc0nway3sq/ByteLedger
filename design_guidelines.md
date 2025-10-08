# ByteLedger Design Guidelines

## Design Approach: Utility-First with Legal Document Aesthetic

**Selected Approach:** Custom design system inspired by legal/financial documents with modern web application patterns. This is a **utility-focused application** where data clarity, trust, and professional presentation are paramount.

**Core Design Principle:** Create a trustworthy, professional environment that mimics the reliability of legal documentation while maintaining modern web app usability for complex financial data analysis.

---

## Core Design Elements

### A. Color Palette

**Light Mode (Primary):**
- Background Base: `48 25% 98%` (cream paper #fffaf0)
- Background Elevated: `48 30% 96%` (lighter cream for cards)
- Surface Lines: `48 15% 88%` (subtle ruled lines)
- Text Primary: `240 8% 15%` (deep charcoal, not pure black)
- Text Secondary: `240 5% 40%` (muted gray for metadata)
- Brand Accent: `174 61% 46%` (#29bdad - teal, use sparingly for CTAs and key actions)
- Success: `142 70% 35%` (muted green for positive gains)
- Danger: `0 65% 45%` (subdued red for losses)
- Warning: `35 85% 50%` (amber for alerts)

**Dark Mode:**
- Background Base: `240 8% 12%` (dark charcoal)
- Background Elevated: `240 8% 16%` (slightly lighter for cards)
- Text Primary: `48 25% 95%` (warm off-white)
- Text Secondary: `240 5% 65%`
- Maintain same accent colors with slightly adjusted saturation

### B. Typography

**Font Families:**
```
Headings: 'Libre Baskerville', serif (Google Fonts)
Body: 'Inter', sans-serif (Google Fonts)
Monospace/Numbers: 'JetBrains Mono', monospace (Google Fonts)
```

**Type Scale:**
- Display (Page Titles): text-4xl font-serif tracking-tight
- H1: text-3xl font-serif font-semibold small-caps
- H2: text-2xl font-serif small-caps
- H3: text-xl font-serif
- Body: text-base font-sans leading-relaxed
- Small: text-sm
- Tiny/Metadata: text-xs text-secondary
- Numbers/Data: font-mono tabular-nums (for perfect alignment)

**Key Typography Rules:**
- All headings use small caps (CSS: `font-variant: small-caps`)
- All numerical values (amounts, prices, percentages) use `font-mono` with `tabular-nums` for alignment
- Generous line-height (1.7 for body, 1.4 for headings)
- Letter spacing: slightly increased for small caps headings

### C. Layout System

**Spacing Primitives:** Use Tailwind units of 2, 4, 6, 8, 12, 16, 20, 24 for consistency
- Micro spacing (within components): p-2, gap-2, m-2
- Standard spacing (between elements): p-4, gap-4, m-4
- Section spacing: py-8, py-12, py-16
- Generous margins: p-6, p-8 for cards and containers

**Grid System:**
- Max content width: `max-w-7xl` for main layouts
- Narrow content (forms, reports): `max-w-4xl`
- Wide tables: Full width with horizontal scroll
- Sidebar navigation: `w-64` fixed

**Container Structure:**
```
Main Layout: Generous margins (px-8 md:px-12 lg:px-16)
Cards: Rounded corners (rounded-lg), subtle shadow (shadow-sm), cream background
Ruled Paper Effect: Repeating horizontal lines via CSS background-image
```

### D. Component Library

**Navigation:**
- Top bar: Fixed header with logo left, wallet connection right, minimal height
- Sidebar (optional): Collapsible left nav for main sections (Import, Ledger, Calculator, Reports, Settings)
- Breadcrumbs: Show current location for deep navigation

**Data Tables:**
- Virtualized scrolling for 50k+ rows
- Sticky header row with column labels in small-caps
- Alternating row backgrounds (very subtle: base vs. base + 2% luminosity)
- Monospace alignment for all numerical columns
- Hover state: Slight background change
- Row actions: Appear on hover (edit, details icons)
- Filters: Inline above table, pill-style filter tags

**Cards & Containers:**
- Paper card aesthetic: `bg-cream rounded-lg shadow-sm border border-ruled-line`
- Generous padding: `p-6` minimum
- Add subtle texture via CSS (fine grain or fibrous paper texture at 2% opacity)

**Forms:**
- Input fields: Outlined style with cream background, focus state with teal ring
- Labels: Small caps, above input
- Radio/Checkbox: Custom styled with teal accent
- File upload: Drag-drop zone with dashed border, generous size
- Validation: Inline errors in subdued red below fields

**Buttons:**
- Primary (CTA): `bg-[#29bdad] text-white` with subtle hover darken
- Secondary: Outlined with teal border
- Tertiary/Ghost: Text only with hover background
- Sizes: Small (px-3 py-1.5), Medium (px-4 py-2), Large (px-6 py-3)
- All buttons: Rounded (rounded-md), font-medium

**Status & Feedback:**
- Toasts: Top-right corner, paper-style card with icon
- Progress bars: Teal with cream background track
- Loading states: Subtle spinner with "Calculating..." text
- Empty states: Centered with illustration placeholder + helpful text

**Modals & Overlays:**
- Backdrop: Dark overlay at 50% opacity
- Modal: Centered paper card, max-w-2xl, with close button
- Drawer: Slide from right for transaction details

**Data Visualization:**
- Tax year summaries: Card-based layout with large numbers (font-mono text-3xl)
- Gains/Losses: Color-coded (green for gains, red for losses) with subtle background tint
- Asset breakdown: Horizontal bar charts using teal/gray

### E. Special Features

**Legal Paper Background Effect:**
```css
Repeating ruled lines: Linear gradient creating horizontal lines every 32px
Margin indicator: Vertical line 64px from left edge (subtle red-pink)
Watermark: Centered, rotated -45deg, very low opacity "ByteLedger" in serif font
```

**Print Styles:**
- Remove navigation and interactive elements
- Optimize for A4 paper
- Ensure black text on white background
- Add page numbers in footer
- Include "ByteLedger Report" watermark on each page

**Accessibility:**
- Minimum contrast ratio: 4.5:1 for all text
- Focus indicators: 2px teal ring on all interactive elements
- Skip links for keyboard navigation
- ARIA labels on all icons and interactive elements
- Form field associations with proper labels

**Animations:**
- Minimal and purposeful only
- Page transitions: Simple fade (200ms)
- Dropdown/modal: Slide + fade (250ms)
- Loading spinners: Smooth rotation
- No distracting scroll animations

---

## Images

**No hero images required.** This is a utility application, not a marketing site.

**Icon System:**
- Use Heroicons (via CDN) for UI elements
- Financial icons: Chart, calculator, document, wallet, upload, download
- Status icons: Check, X, alert triangle, info
- All icons at 20px or 24px size, consistent stroke width

**Optional Illustrations:**
- Empty state illustrations: Simple, line-art style blockchain/ledger themed graphics
- 404/Error pages: Friendly but professional illustration
- Keep minimal and on-brand

---

## Page-Specific Layouts

**Landing/About:** Simple centered content, max-w-4xl, with clear CTAs for "Connect Wallet" and "Upload CSV", brief explanation of privacy promise, link to GitHub

**Import View:** Two-column layout on desktop (Wallet import left, CSV import right), single column on mobile, with import summary table below

**Transactions Ledger:** Full-width virtualized table with toolbar above (search, filters, export button), transaction detail drawer slides from right on row click

**Calculator Results:** Card-based layout with tax year sections, each containing summary numbers and expandable asset breakdowns

**Reports:** Print-optimized layout with report selection sidebar, main content area showing formatted report with export button

**Settings:** Vertical tabs on left (Wallet, Pricing, Tax, Data), content panel on right with form sections

---

**Design Confidence:** This design system balances professional financial tool aesthetics with modern web application usability, creating trust through the legal-paper metaphor while maintaining excellent data readability and user experience.