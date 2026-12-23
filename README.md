# Naengsu Studio · Micro Web Tool 10 — 2027 Bundle Pricing Lab (3-Tier Pricing & Bundle Discount Calculator)

**Live:** https://aniag8043-debug.github.io/bundle-pricing-lab/ (GitHub Pages)
**Hub:** https://aniag8043-debug.github.io/ (untouched by this deploy — separate repository)
**Repo:** `aniag8043-debug/bundle-pricing-lab` (public, standalone — the hub repo is not modified)

A zero-cost, zero-server micro web tool: everything is client-side JavaScript (no API keys, no accounts, no cookies, no tracking, no third-party requests after the page loads). English + Korean live toggle (EN · 한) with automatic browser-language detection and `?lang=ko` / `?lang=en` override, plus an independent currency switch (`$ USD` / `₩ KRW`, approx. ₩1,400 = $1).

## What's inside

### 1 — Goal & platform fee preset
- **Monthly revenue goal** (default $150 / ₩200,000) and an optional **Prepared by** name for the sheet.
- **Platform fee presets** — one click fills a platform's estimated fees; both fields stay editable and a small `Edited` chip appears once you change them:
  - **Etsy** — 9.5% + $0.45 per sale (6.5% transaction + 3% payment [US] + $0.20 listing + $0.25 payment); KRW: 9.5% + ₩630
  - **Gumroad** — 12.9% + $0.80 per sale (10% + $0.50 direct fee + 2.9% + $0.30 card); KRW: 12.9% + ₩1,120
  - **Kmong** — 21.7% (16.4% service fee under ₩700,000 + 3.3% payment network + 10% VAT)
  - **Amazon KDP** — 30% (70% royalty tier)
  - **Direct · Custom** — 0% + 0, enter your own rate
- **Cost per sale (production, ads)** — default $0.50 / ₩700, editable.
- The preset list is described in the UI as **estimated reference, editable** — rates change, so the user can correct them.

### 2 — Products (1–8)
- Add **1–8 products**: name, price and an **In bundle** checkbox. Default example: **Starter $3.50 / Core $8.90 / Pro $19.50** (KO: 스타터 ₩4,900 / 코어 ₩12,460 / 프로 ₩27,300), all three in the bundle.
- Each card shows its own per-sale line: `net $2.22 / sale · 43 to goal` (fee preset + cost per sale applied).
- `+ Add product` (disabled at 8 / 8), delete button (disabled when only one product remains), counter `3 / 8`.

### 3 — Bundle discount & tiers
- **Bundle discount slider** (0–70%, default 20%) with a live `% off` readout and a `singles → bundle` preview (`$31.90 → $25.52`).
- **Good tier** and **Better tier** selectors pick which single products anchor the 2 lower tiers. **Best** is always the bundle of the ticked products.
- Bundle price = singles total × (1 − discount%); USD rounds to cents, KRW rounds to the nearest ₩10.

### 4 — Results (live)
- **Bundle price** vs **singles total** → **savings** and **discount %**
- **Net per bundle sale** = bundle price − (fee % + fixed fee) − cost per sale, and **margin %**
- **Sales to goal** = `ceil(monthly goal / bundle price)` and **weekly pace** (`× 12 / 52`)
- **3-tier pricing table (Good / Better / Best)** — tier chip, offer, includes, price, net / sale (margin %), sales to goal with a mini bar; the Best row carries a `Best value` chip and `−20% · list $31.90`
- **Inline SVG comparison chart** — three horizontal bars: singles total vs bundle price vs monthly goal, with legend values
- **Products in this sheet** table (up to 8 rows) with in-bundle chips and a tfoot: singles total (in bundle) → bundle price (−20%)
- Guardrails: no products / no bundle items / price too low → clear warning message, KPIs show `—`.

### 5 — Sheet (live preview, also the A4 print page)
- Header: `2027 Bundle Pricing Sheet` · `TOOL 10 · NAENGSU STUDIO` · `2027` · language + currency tag.
- Byline: prepared by · platform (fee % + fixed / sale) · bundle discount · date.
- **4 KPIs**: bundle price (list · items), net per bundle (margin %), sales to goal (≈ weekly), you save (% off singles).
- SVG comparison chart + legend; assumptions line (items, discount, fee, cost / sale, goal); 3-tier table; products table; summary sentence; footer.

### 6 — Exports, autosave, print
- **Export JSON** — tool, exportedAt, language, currency, exchangeRate, preparedBy, platform, assumptions, bundle (items, singlesTotal, bundlePrice, savings, discountPct, feePerSale, netPerSale, marginPct, salesToGoalPerMonth, weeklySales, monthlyNetAtGoal), tiers (good / better / best), products.
- **Export CSV** — UTF-8 BOM: summary block, assumptions, bundle results, products, tiers.
- **Print / Save as PDF** — `@media print` prints only the sheet on **one A4 portrait page**.
- **localStorage autosave** (`Saved · HH:MM`, key `naengsu-bundle-pricing-lab-10-v1`); **Reset** returns to the localized example after a confirm dialog.
- **Currency switch** converts goal, prices, cost per sale and fee fixed at ≈ ₩1,400 = $1; language toggle re-fills the localized example until you start editing, then keeps your data.

### 7 — Quiet CTAs (all real, live links, `utm_source=webtool10&utm_medium=organic`)
- **Hub**: https://aniag8043-debug.github.io/
- **Free tools 01–09**: `prompt-builder` · `habit-tracker` · `weekly-timeblock` · `work-email-builder` · `okr-roadmap` · `subscription-audit` · `meeting-cost` · `deep-work-timer` · `freelance-roi` (+ the hub card)
- **Gumroad free starters ($0+)**: `monday-reset-meeting-pack` · `2027-90-day-okr-quarterly-review-pack` · `2027-deep-work-time-blocking-pack`
- **Gumroad All-in-One bundle** (featured): `all-in-one-2027-bundle` — $39 → **$19.50** with `LAUNCH50`
- **Gumroad paid guide 9**: `2027-budget-subscription-audit` — $7 → **$3.50** with `LAUNCH50`
- **Etsy 7th listing**: `4646254691` — USD 8.90 — `naengsustudio.etsy.com` only; **Etsy shop** `Live · 7` badge
- **Amazon live 2**: `B0HX4DQXVJ` Kindle $7.99 · `B0HX4LBDPH` Paperback $14.99
- **Ad slots**: three empty reserved containers (`#ad-slot-top`, `#ad-slot-side`, `#ad-slot-inline`) — AdSense placeholders left empty on purpose; collapse when empty (`display:none`), no ad script is loaded.
- **`www.` Etsy links 0 occurrences · paid Korean Notion product-id fragment 0 occurrences** — enforced by the publish script.
- Footer carries the **AI disclosure**.

### SEO from day one
- `<meta name="robots" content="index,follow,max-image-preview:large">`, canonical `https://aniag8043-debug.github.io/bundle-pricing-lab/`, OG/Twitter cards, JSON-LD `WebApplication`.
- `sitemap.xml` and `robots.txt` shipped in the same first publish.
- Local fonts (no third-party requests), `assets/og-image-1200x630.jpg`, `assets/favicon.svg`.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Page shell, full CSS (warm cream editorial system shared with tools 01–09), print stylesheet, 3 reserved ad slots |
| `app.js` | i18n dictionary (EN/KO), state, fee presets, bundle & tier math, SVG comparison chart, product cards, tier table, events, JSON/CSV export |
| `assets/fonts/*.ttf` | EB Garamond · Inter · JetBrains Mono (local, 7 files) |
| `assets/cover-7-all-in-one-bundle.jpg` | Cover for the All-in-One bundle card |
| `assets/cover-10-budget-subscription-audit.jpg` | Cover for the Gumroad guide 9 and Etsy 7th listing cards |
| `assets/favicon.svg`, `assets/og-image-1200x630.jpg` | Icon + social preview |
| `build_og.py` | Rebuilds the 1200×630 OG image with Pillow |
| `publish_bundle_pricing.py` | Creates the repo, pushes files with the Git Data API, enables Pages + HTTPS, verifies live |
| `sitemap.xml`, `robots.txt`, `.nojekyll` | SEO + Pages |
| `qa_check.py`, `qa-mobile.html`, `qa_upload.py` | Local-only static checks + 390 px iframe QA wrapper + temporary upload/delete helper (never in the final repo tree) |
| `screenshots/` | Desktop / mobile / print captures + sample exports (local only, not published) |

## How to publish again

```bash
python3 publish_bundle_pricing.py   # reads $GITHUB_NAENGSUSTUDIO_PAT (vault) — never printed
```

## QA log (2026-12-23 KST) — pending live checks
