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

## QA log (2026-12-23 KST, live browser + DOM on GitHub Pages)

- **i18n**: `en` 271 keys = `ko` 271 keys (0 diff); HTML `data-i18n*` keys 154 + JS `ui[...]` keys 117 → missing 0, unused 0; `esprima` parse OK.
- **Default EN sample** (`?lang=en`): goal $150 · Etsy 9.5% + $0.45 · cost $0.50 · discount 20% · Starter $3.50 / Core $8.90 / Pro $19.50 → singles total **$31.90**, bundle **$25.52**, save **$6.38 (20%)**, fee $2.87/sale, net **$22.15 (86.8%)**, **6** bundles/mo, ≈ **1.4 / week**. 3-tier table: Good Starter $3.50 → $2.22 (63.4%) · 43; Better Core $8.90 → $7.10 (79.8%) · 17; Best All-in Bundle $25.52 → $22.15 (86.8%) · 6 (`Best value` chip, `−20% · list $31.90`). Products table 3 rows + tfoot $31.90 → $25.52; product cards `net $2.22 / sale · 43 to goal`, `$7.10 · 17`, `$16.70 · 8`. Inline SVG chart 600×96 with 3 bars (singles gold · bundle sage · goal ink) + legend values $31.90 / $25.52 / $150.00.
- **Default KO sample** (한): goal ₩200,000 · Etsy 9.5% + ₩630 · cost ₩700 · 20% · 스타터 ₩4,900 / 코어 ₩12,460 / 프로 ₩27,300 → singles total **₩44,660**, bundle **₩35,730** (rounded to ₩10), save **₩8,930 (20%)**, fee ₩4,024.35, net **₩31,006 (86.8%)**, **6** bundles, 1.4 / week. Tiers: Good ₩4,900 → ₩3,105 (63.4%) · 41; Better ₩12,460 → ₩9,946 (79.8%) · 17; Best ₩35,730 → ₩31,006 (86.8%) · 6. Sheet tag `한국어 · ₩`.
- **Platform presets** (on EN default): Etsy → Gumroad 12.9% + $0.80 (net $20.93 · 82.0%; Good $1.75, Better $6.45) → Kmong 21.7% + 0 (net $19.48 · 76.3%) → Amazon KDP 30% + 0 (net $17.36 · 68.0%; Good $1.95 · 55.7%) → Direct · Custom 0% + 0 (net $25.02 · 98.0%) → Etsy restores (toast shows each preset name; `aria-pressed` follows).
- **Discount slider**: click → 35% → bundle $20.74, net $17.82 (85.9%), 8 sales, savings $11.16 → ArrowLeft ×5 → 30% → bundle $22.33, net $19.26 (86.2%), 7 sales, 1.6/week, savings $9.57. `0–70` step 1, live `20% off` readout and `$31.90 → $25.52` preview.
- **In bundle toggle**: untick Pro → 2 items, list $12.40, bundle $8.68 (30%), net $6.91 (79.6%), 18 sales, 4.2/week, savings $3.72; Pro row becomes `Single only` and card dims (`is-off`).
- **Products**: add 4th (blank) → 4/8; blank card shows `Add a price above 0`, is **not** counted in bundle items (list stays $31.90 · 3 in bundle) and appears as `—` in the product table; add to 8/8 → `+ Add product` disabled; delete product 4 → 3/8, toast `Product removed.`, tier selects re-list; delete is disabled when only one product remains. Typing Starter price 3.5 → 4.5 updates live (net $3.12 · 69.4%, 34 to goal; bundle $26.32 · net $22.87 · 86.9%; select labels re-price).
- **Currency toggle**: `$ USD → ₩ KRW` converts goal 150 → 210,000, prices 3.50 → 4,900 · 8.90 → 12,460 · 19.50 → 27,300, cost 0.50 → 700, fee fixed 0.45 → 630; sheet tag becomes `EN · ₩`, bundle ₩35,730 · net ₩31,006 · 6 sales · savings ₩8,930.
- **Language toggle**: EN ↔ 한 re-fills the localized sample while untouched (`isSample`), keeps edited data otherwise; all 154 static strings + sheet/table/CSV labels switch (verified KO sheet screenshot + KO print).
- **Reset**: confirm dialog (`Reset the pricing lab to the example numbers?`) → EN defaults restored, toast `Reset to the example.`, `Saved · HH:MM` shown.
- **Exports** (`screenshots/sample-export.json` 2,008 B · `.csv` 724 B, UTF-8 BOM): JSON carries tool, assumptions (monthlyRevenueGoal 150, platformFeePct 9.5, fixedFeePerSale 0.45, costPerSale 0.5, bundleDiscountPct 20), bundle (itemCount 3, items, singlesTotal 31.9, bundlePrice 25.52, savings 6.38, discountPct 20, feePerSale 2.87, netPerSale 22.15, marginPct 86.78, salesToGoalPerMonth 6, weeklySales 1.38, monthlyNetAtGoal 132.87), tiers good/better/best, products 3; CSV has summary, assumptions, bundle, products and 3-tier blocks.
- **Print / PDF**: EN 109,599 B → **1 page** (595.0 × 841.9 pt, A4 portrait); KO 211,151 B → **1 page**. Page-1 renders reviewed (`screenshots/bpl-print-*-sample-p1.png`): header, byline, 4 KPIs, SVG chart + legend, assumptions line, 3-tier table with Best value chip, products table + tfoot, summary, footer — all on one page.
- **Layout**: desktop 1920 px — `innerWidth 1920`, `docScrollWidth 1905` (no horizontal overflow). Mobile 390 px (same-origin iframe wrapper `qa-mobile.html`, deleted afterwards, verified 404) — `innerWidth 390`, `scrollWidth 390`, KPIs 2×2 (158px cols), chart legend 1 column, tier & product tables inside `.table-scroll` (overflow-x auto) with swipe hint shown.
- **Links**: 45 external anchors — 44 carry `utm_source=webtool10&utm_medium=organic` (the other is the canonical `<link>`); Etsy 8 (`naengsustudio.etsy.com` + listing `4646254691` only), All-in-One bundle 3, `LAUNCH50` 13 mentions, hub 8, Amazon 6 (2 ASINs), Gumroad 8; **`www.` Etsy links 0 · paid Notion product-id fragment 0**; scripts: `app.js?v=2` only (+ JSON-LD), zero third-party requests.
- **Ad slots**: `#ad-slot-top`, `#ad-slot-side`, `#ad-slot-inline` present and empty → computed `display:none`; no ad script loaded (AdSense placeholders).
- **Fixed during QA**: (1) discount readout showed `20% % off` → `20% off` / `20% 할인` (`f.discountUnit`); (2) blank products (no price) were counted as bundle items → only priced products count; (3) `At a glance` stat labels wrapped → 9px nowrap; (4) cache-buster `app.js?v=1 → v=2`.
- **Screenshots** (`screenshots/`, visually reviewed with `read_file`): `bpl-desktop-top-en.png`, `bpl-desktop-controls-en.png`, `bpl-desktop-sheet-en.png`, `bpl-desktop-discount-tiers-en.png`, `bpl-desktop-discount-cta-en.png`, `bpl-desktop-resources-en.png`, `bpl-desktop-free-tools-en.png`, `bpl-desktop-books-footer-en.png`, `bpl-desktop-top-ko.png`, `bpl-desktop-sheet-ko.png`, `bpl-desktop-sheet-bottom-ko.png`, `bpl-mobile-390-top/calc/sheet/sheet-tables-en.png`, `bpl-print-en-sample.pdf/.png`, `bpl-print-ko-sample.pdf/.png`, `sample-export.json/.csv`.

## Commits (main)

`166d2a14476d030aa460053ba26e2d1037eb272a` initial deploy → `7efc9f7008c54eaa5a4a6517a46bd3acca990362` QA fixes (`app.js?v=2`) → temporary `qa-mobile.html` (`ac668169e7…`) → removed (`ab5b25ca65…`, verified 404) → README QA-log commit (this file).
