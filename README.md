# Portfolio Demo Suite: Ledgerline & Fielddock

A standalone, interactive 2-in-1 React + TypeScript + Tailwind portfolio showcase designed for live client walkthroughs and screen recordings.

## Included Demos

1. **Ledgerline Cloud (`?demo=saas`)** — B2B SaaS Executive Analytics Dashboard
   - Net MRR, ARR run rate, Net Revenue Retention (NRR), and monthly logo churn with period comparisons
   - Global timeframe switcher (`Last 6M`, `Last 12M`, `YTD 2026`) and segment filter (`Enterprise`, `Mid-Market`, `Self-Serve`)
   - Zero-based SVG MRR chart with keyboard-selectable bar details and accessible data table fallback
   - Conversion funnel with step denominators and single-hue sequential 6-month cohort retention matrix
   - Searchable & sortable customer accounts table with slide-over drill-down drawer and CSV export

2. **Fielddock Operations (`?demo=ops`)** — Role-Based Inventory & Approval Portal
   - 1-click role switcher (`Admin`, `Ops Manager`, `Warehouse Staff`) with live permission enforcement
   - Unit cost and gross margin columns are restricted for `Warehouse Staff`, while delete controls are restricted to `Admin`
   - Full SKU create/edit modal, inline `+10` / `-10` stock adjustments, and filtered CSV export
   - Restock approval queue requiring a written decision reason for rejections and updating live SKU stock counts on approval
   - Chronological audit trail with `localStorage` persistence and 1-click demo state reset

## Local Development

```bash
npm install
npm run dev
```

## Verification

```bash
npm run lint
npm test
npm run build
```

## Deploy

### Vercel
```bash
npx vercel --prod
```

### Firebase Hosting
```bash
npm run build
npx firebase-tools login
npx firebase-tools use --add
npx firebase-tools deploy --only hosting
```
