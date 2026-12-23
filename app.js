/* Naengsu Studio · Micro web tool 10
 * 2027 Bundle Pricing Lab — 3-Tier Pricing & Bundle Discount Calculator (A4)
 * 100% client-side: no network requests, no cookies, no tracking.
 */
(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  var LS_KEY = 'naengsu-bundle-pricing-lab-10-v1';
  var MAX_PRODUCTS = 8;
  var NAME_MAX = 40;
  var RATE_KRW = 1400;
  var PLATFORMS = ['etsy', 'gumroad', 'kmong', 'kdp', 'custom'];
  var MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  /* Platform fee estimates — editable in the UI.
   * usd: percent + fixed USD per sale; krw: percent + fixed KRW per sale (approx. ₩1,400 = $1). */
  var FEE_PRESETS = {
    usd: {
      etsy:    { pct: 9.5,  fixed: 0.45 },  // 6.5% transaction + 3% payment (US) + $0.20 listing + $0.25 payment
      gumroad: { pct: 12.9, fixed: 0.80 },  // 10% + $0.50 direct + 2.9% + $0.30 card
      kmong:   { pct: 21.7, fixed: 0 },     // 16.4% service (≤ ₩700k) + 3.3% payment + 10% VAT
      kdp:     { pct: 30,   fixed: 0 },     // 70% royalty tier → 30% platform share
      custom:  { pct: 0,    fixed: 0 }
    },
    krw: {
      etsy:    { pct: 9.5,  fixed: 630 },
      gumroad: { pct: 12.9, fixed: 1120 },
      kmong:   { pct: 21.7, fixed: 0 },
      kdp:     { pct: 30,   fixed: 0 },
      custom:  { pct: 0,    fixed: 0 }
    }
  };

  var DEFAULTS = {
    en: {
      target: 150, cost: 0.50, platform: 'etsy', discount: 20, goodIdx: 0, betterIdx: 1,
      products: [
        { name: 'Starter', price: 3.50 },
        { name: 'Core', price: 8.90 },
        { name: 'Pro', price: 19.50 }
      ]
    },
    ko: {
      target: 200000, cost: 700, platform: 'etsy', discount: 20, goodIdx: 0, betterIdx: 1,
      products: [
        { name: '스타터', price: 4900 },
        { name: '코어', price: 12460 },
        { name: '프로', price: 27300 }
      ]
    }
  };

  var uidSeq = 0;
  function makeId() {
    uidSeq += 1;
    return 'p' + uidSeq.toString(36) + Math.random().toString(36).slice(2, 6);
  }

  /* ============================================================
   *  Small helpers
   * ============================================================ */
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  function trimStr(v) { return (v == null ? '' : String(v)).trim(); }
  function num(v) { var n = Number(v); return isFinite(n) ? n : 0; }
  function round2(n) { return Math.round(n * 100) / 100; }
  function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }
  function fill(tpl, map) {
    return String(tpl == null ? '' : tpl).replace(/\{(\w+)\}/g, function (m, k) {
      return Object.prototype.hasOwnProperty.call(map, k) ? String(map[k]) : m;
    });
  }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function currencyOf(lang) { return lang === 'ko' ? 'krw' : 'usd'; }
  function symOf(cur) { return cur === 'krw' ? '₩' : '$'; }
  function fmtMoney(n) {
    var v = Number(n);
    if (!isFinite(v)) v = 0;
    var neg = v < 0;
    var a = Math.abs(v);
    if (state && state.currency === 'krw') {
      return (neg ? '-' : '') + '₩' + Math.round(a).toLocaleString('en-US');
    }
    return (neg ? '-' : '') + '$' + a.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function fmtInt(n) {
    if (n == null || !isFinite(Number(n))) return '—';
    return Math.round(Number(n)).toLocaleString('en-US');
  }
  function fmtNum(n) {
    if (n == null || !isFinite(Number(n))) return '—';
    return (Math.round(Number(n) * 10) / 10).toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  }
  function fmtPct(n) {
    var v = Number(n);
    if (!isFinite(v)) v = 0;
    return (Math.round(v * 10) / 10).toFixed(1);
  }
  function fmtToday(lang) {
    var d = new Date();
    if (lang === 'ko') return d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일';
    return MONTHS_EN[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear();
  }
  function convertAmount(v, from, to) {
    if (v == null) return v;
    var n = Number(v); if (!isFinite(n)) return v;
    if (from === 'usd' && to === 'krw') return Math.round(n * RATE_KRW / 10) * 10;
    if (from === 'krw' && to === 'usd') return Math.round(n / RATE_KRW * 100) / 100;
    return n;
  }
  function sanitizeNum(v, lo, hi) {
    if (v === null || v === undefined || v === '') return null;
    var n = Number(v);
    if (!isFinite(n)) return null;
    return clamp(n, lo, hi);
  }
  function parseInput(v, max) {
    var s = trimStr(v);
    if (s === '') return null;
    var n = Number(s);
    if (!isFinite(n) || n < 0) return null;
    return clamp(n, 0, max || 1e12);
  }

  /* ============================================================
   *  i18n dictionary — ui + platform presets
   * ============================================================ */
  var DICT = {
    /* ---------------------------------------------------------- EN */
    en: {
      ui: {
        'meta.title': '2027 Bundle Pricing Lab — 3-Tier Pricing & Bundle Discount Calculator — Naengsu Studio',
        'meta.desc': 'Free in-browser calculator for digital product sellers and freelancers: add 1–8 products, build a Good / Better / Best 3-tier pricing table and a bundle with a discount slider. See singles total vs bundle price, savings, discount %, net profit per sale after platform fees (Etsy, Gumroad, Kmong, Amazon KDP or custom) and how many sales you need to reach a $150 monthly goal — with an inline SVG comparison chart. EN / 한국어, $ / ₩ switch, one-page A4 print, JSON & CSV export. No sign-up.',

        'band.text': 'Launch Special — 50% Off Naengsu Studio Guides',
        'band.codePrefix': 'Code',
        'band.auto': 'auto-applied',

        'nav.calc': 'Calculator',
        'nav.resources': 'Resources',
        'nav.hub': 'Hub ↗',
        'nav.langAria': 'Language',
        'nav.curAria': 'Currency',

        'hero.eyebrow': 'Naengsu Studio · Free micro tool 10',
        'hero.title': 'Price in tiers. <em>Bundle with confidence.</em>',
        'hero.lede': 'Add up to eight products, set a Good / Better / Best 3-tier ladder, then dial in a bundle discount. The page shows singles total vs bundle price, what buyers save, what you keep per sale after platform fees, and how many sales it takes to reach your monthly goal — with a live SVG comparison chart. Print one clean A4 page or export JSON and CSV. Everything stays in your browser.',
        'hero.pill1': '1–8 products → Good · Better · Best ladder',
        'hero.pill2': 'Bundle discount slider → price, savings, % off',
        'hero.pill3': 'Net per sale with platform fee presets',
        'hero.pill4': 'Sales needed for a $150 / ₩200,000 goal',
        'hero.pill5': 'SVG comparison chart: singles · bundle · goal',
        'hero.pill6': 'EN / 한 toggle · $ / ₩ switch · A4 print · JSON · CSV',
        'hero.cta1': 'Open the calculator',

        'ed.kicker': '01 — Bundle pricing lab',
        'ed.title': 'Set your products. <em>See the bundle math.</em>',
        'ed.sub': 'A calm one-page pricing sheet for digital product sellers and freelancers. Add your products and a bundle discount on the left — the sheet on the right rebuilds the 3-tier table, the comparison chart and the sales-to-goal math live, and prints on a single A4 page.',

        'step.profile': '1 · Goal & profile',
        'f.preparedLabel': 'Prepared by',
        'f.optional': 'optional',
        'f.preparedPh': 'e.g., Minsoo Kim',
        'f.targetLabel': 'Monthly revenue goal',
        'f.currencyLabel': 'Currency',
        'f.currencyNote': 'Fees are editable estimates — platform rates change, so check the current rate. $ / ₩ converts at about ₩1,400 = $1.',

        'step.platform': '2 · Platform fee preset',
        'ed.platformHint': 'One click fills a platform’s estimated fees — edit the two fields after if you know your exact rate.',
        'f.feePct': 'Platform fee (%)',
        'f.feeFixed': 'Fixed fee per sale',
        'f.feeNote': 'Estimated reference, editable.',
        'f.feeEdited': 'Edited',
        'f.costPerSale': 'Cost per sale (production, ads)',

        'step.products': '3 · Products (1–8)',
        'ed.addProduct': '+ Add product',
        'f.productsHint': 'Tick the products that go into the bundle. Example: Starter, Core and Pro as one 3-item all-in bundle. Leave the bundle box unticked for products you sell only on their own.',
        'ed.prNamePh': 'Product name',
        'ed.prPrice': 'Price',
        'ed.prBundle': 'In bundle',
        'ed.prDelAria': 'Delete product {n}',
        'ed.prDelTitle': 'Delete',
        'ed.prCalc': 'net {net} / sale · {units} to goal',
        'ed.prCalcInvalid': 'Add a price above 0',
        'ed.productPlaceholder': 'Product {n}',

        'step.bundle': '4 · Bundle discount & tiers',
        'f.discountLabel': 'Bundle discount',
        'f.discountUnit': 'off',
        'f.discPreview': '{list} → {bundle}',
        'f.goodTier': 'Good tier — single product',
        'f.betterTier': 'Better tier — single product',
        'f.tierHint': 'Best is always the bundle of ticked products. Pick which single product anchors Good and Better — the sheet lays them out as a Good / Better / Best price table.',

        'ed.reset': 'Reset',
        'ed.saved': 'Saved automatically',
        'ed.savedAt': 'Saved · {time}',
        'ed.resetAsk': 'Reset the pricing lab to the example numbers?',
        'ed.resetToast': 'Reset to the example.',

        'prev.kicker': 'Live preview',
        'prev.meta': 'Bundle {price} · {units} sales / mo · {net} net / bundle',
        'prev.exportJson': 'Export JSON',
        'prev.exportCsv': 'Export CSV',
        'prev.print': '🖨️ Print / Save as PDF',

        'stats.title': 'At a glance',
        'stats.bundle': 'Bundle price',
        'stats.net': 'Net / bundle',
        'stats.sales': 'Sales to goal',
        'stats.note': 'Goal, fees, products and discount are saved only in this browser.',

        'how.title': 'How to use it',
        'how.step1': 'Type the monthly revenue you want, and pick a currency ($ or ₩).',
        'how.step2': 'Choose a platform preset — Etsy, Gumroad, Kmong, Amazon KDP or Custom — then adjust the fee %, fixed fee per sale and cost per sale if you know your exact numbers.',
        'how.step3': 'Add 1–8 products with a price, and tick the ones that go into the bundle.',
        'how.step4': 'Drag the bundle discount slider and pick the Good and Better single products. The sheet rebuilds the 3-tier table, comparison chart and sales-to-goal math live.',
        'how.step5': 'Print one A4 page or export JSON / CSV.',
        'how.tip': 'Print tip: turn off “Headers and footers” in your browser’s print dialogue for the cleanest page. Everything you type is saved only in this browser.',

        'done.title': 'Pricing sorted. Now the toolkit.',
        'done.sub': 'The 2027 All-in-One Productivity & AI Master Bundle collects six systems — planner, prompts, life OS and more — for $39 → $19.50 with LAUNCH50. Prefer a single printable? The Etsy edition of the budget & subscription audit system is USD 8.90.',
        'done.cta1': 'All-in-One bundle · $19.50 →',
        'done.cta2': 'Etsy edition · $8.90 →',

        'sheet.kicker': '2027 Bundle Pricing Sheet',
        'sheet.tool': 'TOOL 10 · NAENGSU STUDIO',
        'sheet.tagLang': 'EN',
        'sheet.preparedBy': 'Prepared by',
        'sheet.preparedByPh': 'Name (optional)',
        'sheet.platform': 'Platform',
        'sheet.date': 'Date',
        'sheet.discount': 'Bundle discount',
        'sheet.feeValue': '{pct}% + {fixed} / sale',
        'sheet.kpiBundle': 'Bundle price',
        'sheet.kpiBundleSub': 'list {list} · {n} items',
        'sheet.kpiNet': 'Net per bundle',
        'sheet.kpiNetSub': 'margin {m}%',
        'sheet.kpiSales': 'Sales to goal',
        'sheet.kpiSalesSub': '≈ {weekly} / week',
        'sheet.kpiSave': 'You save',
        'sheet.kpiSaveSub': '{d}% off singles',
        'sheet.cmpTitle': 'Singles total vs bundle vs goal',
        'sheet.cmpNote': 'per sale · monthly goal',
        'sheet.cmpAria': 'Bar chart comparing the singles total, the bundle price and the monthly revenue goal',
        'sheet.cmpSingles': 'Singles total',
        'sheet.cmpBundle': 'Bundle price',
        'sheet.cmpGoal': 'Monthly goal',
        'sheet.assumeItems': 'Items',
        'sheet.assumeDiscount': 'Discount',
        'sheet.assumeFee': 'Fee',
        'sheet.assumeCost': 'Cost / sale',
        'sheet.assumeGoal': 'Goal',
        'sheet.tierTitle': '3-tier pricing table (Good / Better / Best)',
        'sheet.tierNote': 'Good · Better · Best',
        'sheet.tierGood': 'Good',
        'sheet.tierBetter': 'Better',
        'sheet.tierBest': 'Best',
        'sheet.tierGoodSub': 'Entry single',
        'sheet.tierBetterSub': 'Core single',
        'sheet.tierBestSub': 'Bundle value',
        'sheet.bestChip': 'Best value',
        'sheet.tableHint': 'Swipe the table sideways for Price, Net / sale & Sales to goal →',
        'sheet.colTier': 'Tier',
        'sheet.colOffer': 'Offer',
        'sheet.colPrice': 'Price',
        'sheet.colNet': 'Net / sale',
        'sheet.colSales': 'Sales to goal',
        'sheet.includesSingle': '1 product',
        'sheet.includesBundle': '{n} products · list {list}',
        'sheet.tierPriceOff': '−{d}% · list {list}',
        'sheet.productsTitle': 'Products in this sheet',
        'sheet.colNo': '#',
        'sheet.colProduct': 'Product',
        'sheet.colInBundle': 'In bundle',
        'sheet.inYes': 'In bundle',
        'sheet.inNo': 'Single only',
        'sheet.productsTotal': 'Singles total ({n} in bundle)',
        'sheet.productsBundle': 'Bundle price (−{d}%)',
        'sheet.productsEmpty': 'Add a product in step 3 to list it here.',
        'sheet.bundleName': 'All-in Bundle',
        'sheet.summary': 'Your {n}-item bundle lists at <strong>{list}</strong> and sells for <strong>{bundle}</strong> — <strong>{savings}</strong> ({d}%) off. After {platform} fees and {cost} cost per sale you keep <strong>{net}</strong> per bundle ({m}%). At {bundle} each, you need <strong>{units} bundles</strong> to reach your {goal} goal — about {weekly} a week.',
        'sheet.invalidNoProducts': 'Add a product with a price above 0 to start.',
        'sheet.invalidNoBundle': 'Tick at least one product for the bundle to see the bundle math.',
        'sheet.invalidLow': 'Bundle price is too low after fees and cost per sale. Raise prices or lower the discount.',
        'sheet.foot': 'Free 3-Tier Pricing & Bundle Discount Calculator · estimates only',

        'toast.platform': '{name} fees applied.',
        'toast.deleted': 'Product removed.',
        'toast.max': 'Up to 8 products.',
        'toast.exportJson': 'JSON exported.',
        'toast.exportCsv': 'CSV exported.',

        'csv.title': '2027 Bundle Pricing Sheet',
        'csv.preparedBy': 'Prepared by',
        'csv.exported': 'Exported at',
        'csv.currency': 'Currency',
        'csv.platform': 'Platform',
        'csv.goal': 'Monthly revenue goal',
        'csv.discount': 'Bundle discount %',
        'csv.feePct': 'Platform fee %',
        'csv.feeFixed': 'Fixed fee per sale',
        'csv.cost': 'Cost per sale',
        'csv.bundle': 'Bundle',
        'csv.items': 'Items in bundle',
        'csv.singlesTotal': 'Singles total',
        'csv.bundlePrice': 'Bundle price',
        'csv.savings': 'Savings',
        'csv.discountPct': 'Discount %',
        'csv.feePerSale': 'Fee per bundle sale',
        'csv.netPerSale': 'Net per bundle sale',
        'csv.marginPct': 'Margin %',
        'csv.salesToGoal': 'Bundles to goal (month)',
        'csv.weekly': 'Bundles per week',
        'csv.monthlyNet': 'Monthly net at goal',
        'csv.products': 'Products',
        'csv.name': 'Product',
        'csv.price': 'Price',
        'csv.inBundle': 'In bundle',
        'csv.yes': 'Yes',
        'csv.no': 'No',
        'csv.tiers': '3-tier pricing',
        'csv.tier': 'Tier',
        'csv.offer': 'Offer',
        'csv.tierPrice': 'Price',
        'csv.tierNet': 'Net / sale',
        'csv.tierMargin': 'Margin %',
        'csv.tierSales': 'Sales to goal',

        'res.kicker': '02 — Keep going',
        'res.title': 'Free to use. <em>Quiet extras</em> if you want more.',
        'res.sub': 'Everything below is a real, live Naengsu Studio item: the other free browser tools 01–09, three free Gumroad starters ($0+), the 2027 All-in-One bundle at $19.50 and the Monthly Budget & Subscription Audit System at $3.50 with LAUNCH50, the Etsy 7th listing at USD 8.90, two live books on Amazon, and the NaengsuStudio Etsy shop.',
        'res.freeTitle': 'Free tools & starters',
        'res.paidTitle': 'Guides · 50% off',
        'res.paidPill': '50% off',
        'res.booksTitle': 'Books & shop',
        'res.amazonHead': 'Live · 2',
        'res.amazonSub': 'Kindle eBook · Paperback',
        'res.etsyHead': 'Live · 7',
        'res.etsySub': 'printable PDF planners & digital packs — Share & Save link',
        'res.etsyNote': 'Printable 2027 planners, digital sticker packs and wallpaper sets live in the same shop — one Share & Save link, no middlemen.',
        'res.viewAmazon': 'View on Amazon',
        'res.viewEtsy': 'View on Etsy',
        'res.viewEtsyShop': 'Visit the Etsy shop',

        'cta.tool': 'Open the free tool',
        'cta.pack': 'Get the free pack',

        'free1.badge': 'Hub · All in one',
        'free1.title': 'Naengsu Studio 2027 Hub',
        'free1.desc': 'Every free tool, guide, planner and store link on one calm page.',
        'free1.cta': 'Open the hub',
        'free2.badge': 'Free tool 01 · EN / 한',
        'free2.title': '2027 AI Prompt Builder & Weekly Checklist',
        'free2.desc': 'Build work prompts and print a one-page weekly focus sheet.',
        'free3.badge': 'Free tool 02 · EN / 한',
        'free3.title': '2027 Habit & Goal Tracker — A4 PDF',
        'free3.desc': 'Weekly, monthly and 12-week habit sheets with a live A4 preview and JSON / CSV export.',
        'free4.badge': 'Free tool 03 · EN / 한',
        'free4.title': '2027 Weekly Timeblock & Meeting 3-Line Summary',
        'free4.desc': 'Block the week 08:00–20:00 and wrap any meeting in three lines — one-page A4 PDF.',
        'free5.badge': 'Free tool 04 · EN / 한',
        'free5.title': 'Work Email & Polite Decline Generator',
        'free5.desc': 'Six work situations and four tones — a ready-to-send subject and body in 10 seconds, printed as a clean A4 letter.',
        'free6.badge': 'Free tool 05 · EN / 한',
        'free6.title': '90-Day Goal & OKR Roadmap',
        'free6.desc': 'A 90-day quarter, 3 objectives × 3 key results, a 12-week Gantt matrix and one-page A4 print.',
        'free7.badge': 'Free tool 06 · EN / 한',
        'free7.title': '2027 Subscription Audit & Savings Calculator',
        'free7.desc': 'List every subscription, see monthly and annual spend, savings and category share on one A4 page.',
        'free8.badge': 'Free tool 07 · EN / 한',
        'free8.title': '2027 Meeting Cost & Agenda Timer',
        'free8.desc': 'Price the hour: cost per meeting, per month and per year, a live per-second timer and a timeboxed agenda.',
        'free9.badge': 'Free tool 08 · EN / 한',
        'free9.title': '2027 Deep Work & Pomodoro Timer',
        'free9.desc': '25/5, 50/10, 90/20 or custom focus blocks, a Web Audio chime, session tags with focus totals, a weekly chart and distraction Top 3.',
        'free10.badge': 'Free tool 09 · EN / 한',
        'free10.title': '2027 Freelance & Digital Product ROI Calculator',
        'free10.desc': 'Turn a monthly net goal into net per sale, margin %, break-even units and a revenue-split chart with a 3-product comparison.',
        'free11.badge': 'Gumroad · $0+ · Free starter',
        'free11.title': '2027 Monday Reset & 3-Line Meeting Summary Pack',
        'free11.desc': 'A 12-page A4 printable: a 20-minute Monday reset, weekly timeblock, 3-line meeting summary and 5 AI prompts.',
        'free12.badge': 'Gumroad · $0+ · Free starter',
        'free12.title': '2027 90-Day OKR & Quarterly Review Pack',
        'free12.desc': 'A 10-page A4 printable: 90-day OKR setup, 12-week Gantt matrix, weekly check-in log and Day 90 retrospective.',
        'free13.badge': 'Gumroad · $0+ · Free starter',
        'free13.title': '2027 Deep Work & Daily Time-Blocking Pack',
        'free13.desc': 'A 10-page A4 printable: daily deep-work blocks, a weekly focus map and a distraction log — $0+ (recommended $3).',

        'paid.bundleFlag': 'Featured bundle · 50% OFF',
        'paid.bundleSub': '6 systems in one ZIP · $63 value · English',
        'paid.bundleDesc': 'The whole shelf in one download: the 2027 planner, 30 AI prompts, Second Brain life OS, Executive AI Prompt Bible, the AI writing guide and the planner sticker pack — a built-in bundle price of $39 → $19.50.',
        'paid.bundleCta': 'Get the bundle',
        'paid.auditFlag': 'Guide 9 · 50% OFF',
        'paid.auditSub': '16-page A4 PDF + 3 CSV templates · English',
        'paid.auditDesc': 'The full 2027 Monthly Budget & Subscription Audit System: an annual dashboard, a monthly budget, fixed · variable · savings lines, a subscription audit with Keep · Downgrade · Cancel verdicts, a side-hustle income log and 3 CSV templates for Excel, Google Sheets or Notion.',
        'paid.auditCta': 'Get the Audit System',
        'paid.etsyFlag': 'Etsy listing · 7th',
        'paid.etsySub': '14-page A4 PDF + 3 CSV templates · USD 8.90 · instant download',
        'paid.etsyDesc': 'The Etsy edition of the 2027 budget system: an annual dashboard, a monthly budget, a subscription audit with Keep · Downgrade · Cancel verdicts, a side-hustle income log and 3 CSV templates.',
        'paid.etsyCta': 'View on Etsy',
        'paid.etsyOff': 'Etsy',
        'paid.etsyNote': 'Etsy listing · printable PDF + CSV zip · USD 8.90 · Share & Save link',
        'paid.autoShort': 'applied automatically at checkout',
        'paid.allCta': 'See everything on the hub →',

        'book.am1meta': '50 prompts for reports, proposals, strategy & meetings',
        'book.am2meta': '134 pages · US Letter 8.5 × 11 · ASIN B0HX4LBDPH',
        'book.et7meta': '14 pages · A4 · PDF + 3 CSV templates',

        'band2.title': 'Everything above is free. The guides keep the lights on.',
        'band2.sub': 'One-time purchases, instant download — 50% off with LAUNCH50, applied automatically through these links.',
        'band2.cta': 'See all products on the hub →',

        'quiet.title': 'A quiet corner — more from Naengsu Studio',
        'quiet.hub': 'Free web tool hub · aniag8043-debug.github.io',
        'quiet.etsy': 'Etsy shop · naengsustudio.etsy.com',
        'quiet.amazon1': 'Amazon · Executive AI Prompt Bible',
        'quiet.amazon2': 'Amazon · 2027 Minimalist Daily & Weekly Planner',
        'quiet.bundle': 'Gumroad · All-in-One 2027 Bundle ($19.50 with LAUNCH50)',

        'footer.tagline': 'Calm 2027 systems & practical AI workflows — made in South Korea. Free micro tools, Notion templates and calm planners from one shelf.',
        'footer.ai': '<strong>AI disclosure.</strong> Naengsu Studio tools, templates, articles and this page were drafted and edited with the help of an AI assistant (Pickle AI assistant), and directed and reviewed by the publisher.',
        'footer.privacy': 'Private by design: your goal, fees, products and discount stay in this browser’s local storage. No account, no server, no tracking.',
        'footer.made': 'Made with care — and a little AI.'
      },
      platforms: {
        etsy:    { name: 'Etsy',            blurb: 'Transaction 6.5% + payment 3% + listing / payment fixed fee' },
        gumroad: { name: 'Gumroad',         blurb: '10% direct fee + 2.9% + fixed card fee per sale' },
        kmong:   { name: 'Kmong',           blurb: '16.4% service + 3.3% payment + 10% VAT ≈ 21.7% (under ₩700k)' },
        kdp:     { name: 'Amazon KDP',      blurb: '70% royalty tier → 30% fee (eBook $2.99–$9.99)' },
        custom:  { name: 'Direct · Custom', blurb: 'No platform fee — enter your own rate' }
      }
    },

    /* ---------------------------------------------------------- KO */
    ko: {
      ui: {
        'meta.title': '2027 번들 가격 실험실 — 3단 가격표·번들 할인 계산기 — 냉수 스튜디오',
        'meta.desc': '무료 디지털 상품 번들 가격 계산기: 상품 1~8개를 입력하고 Good·Better·Best 3단 가격표와 번들 할인율 슬라이더를 조절하세요. 단품 합계 vs 번들 가격, 절약액, 할인율, 플랫폼 수수료(Etsy·Gumroad·크몽·Amazon KDP·직접 입력) 반영 건당 순수익, 월 목표 매출(₩200,000/$150) 달성 필요 판매 건수를 실시간으로 계산합니다. 인라인 SVG 비교 차트, 한국어·영어, $·₩ 전환, A4 한 장 인쇄/PDF, JSON·CSV 내보내기. 회원가입 없음.',

        'band.text': '런칭 특가 — 냉수 스튜디오 가이드 50% 할인',
        'band.codePrefix': '코드',
        'band.auto': '자동 적용',

        'nav.calc': '계산기',
        'nav.resources': '자료실',
        'nav.hub': '허브 ↗',
        'nav.langAria': '언어',
        'nav.curAria': '통화',

        'hero.eyebrow': '냉수 스튜디오 · 무료 마이크로 툴 10',
        'hero.title': '3단으로 가격을 세우고, <em>번들로 묶어 보세요.</em>',
        'hero.lede': '상품을 최대 8개까지 넣고 Good·Better·Best 3단 가격을 세운 뒤, 번들 할인율을 조절해 보세요. 단품 합계와 번들 가격, 고객이 아끼는 금액, 플랫폼 수수료를 뺀 건당 순수익, 월 목표에 닿는 판매 건수를 실시간 SVG 비교 차트와 함께 보여 줍니다. A4 한 장으로 인쇄하거나 JSON·CSV로 내보내세요. 모든 내용은 브라우저 안에만 저장됩니다.',
        'hero.pill1': '상품 1~8개 → Good·Better·Best 3단',
        'hero.pill2': '번들 할인 슬라이더 → 가격·절약액·할인율',
        'hero.pill3': '플랫폼 수수료 프리셋 반영 건당 순수익',
        'hero.pill4': '$150 / ₩200,000 목표 필요 판매 건수',
        'hero.pill5': 'SVG 비교 차트: 단품 · 번들 · 목표',
        'hero.pill6': 'EN / 한 · $ / ₩ · A4 인쇄 · JSON · CSV',
        'hero.cta1': '계산기 열기',

        'ed.kicker': '01 — 번들 가격 실험실',
        'ed.title': '상품을 넣고, <em>번들 수식을 보세요.</em>',
        'ed.sub': '디지털 상품 판매자와 프리랜서를 위한 차분한 한 장 가격 시트입니다. 왼쪽에서 상품과 번들 할인을 정하면 오른쪽 시트가 3단 가격표, 비교 차트, 목표 판매 건수를 실시간으로 다시 계산하고 A4 한 장으로 인쇄됩니다.',

        'step.profile': '1 · 목표 및 작성자',
        'f.preparedLabel': '작성자',
        'f.optional': '선택',
        'f.preparedPh': '예: 은성훈',
        'f.targetLabel': '월 목표 매출',
        'f.currencyLabel': '통화',
        'f.currencyNote': '수수료는 편집 가능한 추정 참고치입니다 — 플랫폼 요율은 바뀔 수 있으니 현재 요율을 확인하세요. $ / ₩는 약 ₩1,400 = $1 기준으로 환산합니다.',

        'step.platform': '2 · 플랫폼 수수료 프리셋',
        'ed.platformHint': '한 번 누르면 플랫폼의 추정 수수료가 채워집니다 — 정확한 요율을 안다면 아래 두 칸에서 고치세요.',
        'f.feePct': '플랫폼 수수료 (%)',
        'f.feeFixed': '건당 고정 수수료',
        'f.feeNote': '추정 참고치, 편집 가능.',
        'f.feeEdited': '편집됨',
        'f.costPerSale': '건당 비용 (제작·광고)',

        'step.products': '3 · 상품 (1~8개)',
        'ed.addProduct': '+ 상품 추가',
        'f.productsHint': '번들에 넣을 상품에 체크하세요. 예: 스타터·코어·프로를 3종 올인원 번들로. 단품으로만 팔 상품은 번들 체크를 해제하세요.',
        'ed.prNamePh': '상품 이름',
        'ed.prPrice': '단가',
        'ed.prBundle': '번들 포함',
        'ed.prDelAria': '상품 {n} 삭제',
        'ed.prDelTitle': '삭제',
        'ed.prCalc': '건당 순수익 {net} · 목표 {units}건',
        'ed.prCalcInvalid': '0보다 큰 단가를 입력하세요',
        'ed.productPlaceholder': '상품 {n}',

        'step.bundle': '4 · 번들 할인 및 3단',
        'f.discountLabel': '번들 할인율',
        'f.discountUnit': '할인',
        'f.discPreview': '{list} → {bundle}',
        'f.goodTier': 'Good 단계 — 단품 하나',
        'f.betterTier': 'Better 단계 — 단품 하나',
        'f.tierHint': 'Best는 항상 체크된 상품들의 번들입니다. Good과 Better에 어떤 단품을 놓을지 고르세요 — 시트가 Good / Better / Best 3단 가격표로 정리합니다.',

        'ed.reset': '초기화',
        'ed.saved': '자동 저장됨',
        'ed.savedAt': '저장됨 · {time}',
        'ed.resetAsk': '가격 실험실을 예시 숫자로 초기화할까요?',
        'ed.resetToast': '예시로 초기화했습니다.',

        'prev.kicker': '실시간 미리보기',
        'prev.meta': '번들 {price} · 월 {units}건 · 건당 순수익 {net}',
        'prev.exportJson': 'JSON 내보내기',
        'prev.exportCsv': 'CSV 내보내기',
        'prev.print': '🖨️ 인쇄 / PDF로 저장',

        'stats.title': '한눈에 보기',
        'stats.bundle': '번들 가격',
        'stats.net': '번들당 순수익',
        'stats.sales': '목표 판매 건수',
        'stats.note': '목표, 수수료, 상품, 할인은 이 브라우저에만 저장됩니다.',

        'how.title': '사용 방법',
        'how.step1': '매달 벌고 싶은 매출을 입력하고 통화($ 또는 ₩)를 고릅니다.',
        'how.step2': '플랫폼 프리셋(Etsy·Gumroad·크몽·Amazon KDP·직접 입력)을 고른 뒤, 정확한 값을 안다면 수수료 %, 건당 고정 수수료, 건당 비용을 고칩니다.',
        'how.step3': '상품을 1~8개까지 단가와 함께 넣고, 번들에 넣을 상품에 체크합니다.',
        'how.step4': '번들 할인율 슬라이더를 움직이고 Good·Better 단품을 고르세요. 시트가 3단 가격표, 비교 차트, 목표 판매 건수를 실시간으로 다시 계산합니다.',
        'how.step5': 'A4 한 장으로 인쇄하거나 JSON·CSV로 내보내세요.',
        'how.tip': '인쇄 팁: 브라우저 인쇄 창에서 ‘머리글 및 바닥글’을 끄면 가장 깔끔합니다. 입력한 내용은 이 브라우저에만 저장됩니다.',

        'done.title': '가격은 정리됐습니다. 이제 도구 차례입니다.',
        'done.sub': '2027 올인원 프로덕티비티 & AI 마스터 번들은 플래너·프롬프트·라이프 OS 등 여섯 시스템을 $39 → LAUNCH50로 $19.50에 담았습니다. 인쇄용 한 종을 원하시면 예산·구독 감사 시스템의 Etsy 에디션(USD 8.90)도 있습니다.',
        'done.cta1': '올인원 번들 · $19.50 →',
        'done.cta2': 'Etsy 에디션 · $8.90 →',

        'sheet.kicker': '2027 번들 가격 시트',
        'sheet.tool': 'TOOL 10 · NAENGSU STUDIO',
        'sheet.tagLang': '한국어',
        'sheet.preparedBy': '작성자',
        'sheet.preparedByPh': '이름 (선택)',
        'sheet.platform': '플랫폼',
        'sheet.date': '계산일',
        'sheet.discount': '번들 할인',
        'sheet.feeValue': '{pct}% + 건당 {fixed}',
        'sheet.kpiBundle': '번들 가격',
        'sheet.kpiBundleSub': '단품 합계 {list} · {n}종',
        'sheet.kpiNet': '번들당 순수익',
        'sheet.kpiNetSub': '마진율 {m}%',
        'sheet.kpiSales': '목표 판매 건수',
        'sheet.kpiSalesSub': '주간 약 {weekly}건',
        'sheet.kpiSave': '절약액',
        'sheet.kpiSaveSub': '단품 대비 {d}% 할인',
        'sheet.cmpTitle': '단품 합계 · 번들 · 목표 매출 비교',
        'sheet.cmpNote': '건당 가격 · 월 목표',
        'sheet.cmpAria': '단품 합계, 번들 가격, 월 목표 매출을 비교한 막대 차트',
        'sheet.cmpSingles': '단품 합계',
        'sheet.cmpBundle': '번들 가격',
        'sheet.cmpGoal': '월 목표 매출',
        'sheet.assumeItems': '상품 수',
        'sheet.assumeDiscount': '할인율',
        'sheet.assumeFee': '수수료',
        'sheet.assumeCost': '건당 비용',
        'sheet.assumeGoal': '월 목표',
        'sheet.tierTitle': '3단 가격표 (Good / Better / Best)',
        'sheet.tierNote': 'Good · Better · Best',
        'sheet.tierGood': 'Good',
        'sheet.tierBetter': 'Better',
        'sheet.tierBest': 'Best',
        'sheet.tierGoodSub': '입문 단품',
        'sheet.tierBetterSub': '핵심 단품',
        'sheet.tierBestSub': '번들 최고가',
        'sheet.bestChip': '최고 가치',
        'sheet.tableHint': '표를 옆으로 밀어 가격·건당 순수익·목표 건수를 보세요 →',
        'sheet.colTier': '단계',
        'sheet.colOffer': '구성',
        'sheet.colPrice': '가격',
        'sheet.colNet': '건당 순수익',
        'sheet.colSales': '목표 건수',
        'sheet.includesSingle': '상품 1종',
        'sheet.includesBundle': '상품 {n}종 · 합계 {list}',
        'sheet.tierPriceOff': '−{d}% · 합계 {list}',
        'sheet.productsTitle': '이 시트의 상품',
        'sheet.colNo': '#',
        'sheet.colProduct': '상품',
        'sheet.colInBundle': '번들',
        'sheet.inYes': '번들 포함',
        'sheet.inNo': '단품만',
        'sheet.productsTotal': '단품 합계 (번들 {n}종)',
        'sheet.productsBundle': '번들 가격 (−{d}%)',
        'sheet.productsEmpty': '3번 단계에서 상품을 추가하면 여기에 나열됩니다.',
        'sheet.bundleName': '올인원 번들',
        'sheet.summary': '상품 {n}종 번들의 단품 합계는 <strong>{list}</strong>, 번들 가격은 <strong>{bundle}</strong>입니다 — <strong>{savings}</strong> ({d}%) 할인. {platform} 수수료와 건당 비용 {cost}을 빼면 번들 한 건당 <strong>{net}</strong> ({m}%)이 남습니다. {bundle}에 팔면 월 목표 {goal}까지 <strong>{units}건</strong>, 일주일에 약 {weekly}건입니다.',
        'sheet.invalidNoProducts': '0보다 큰 단가의 상품을 추가하면 계산이 시작됩니다.',
        'sheet.invalidNoBundle': '번들에 넣을 상품을 하나 이상 체크하면 번들 수식이 계산됩니다.',
        'sheet.invalidLow': '수수료와 건당 비용을 빼면 번들 가격이 충분하지 않습니다. 단가를 올리거나 할인율을 낮춰 보세요.',
        'sheet.foot': '무료 3단 가격·번들 할인 계산기 · 참고용 추정치',

        'toast.platform': '{name} 수수료를 적용했습니다.',
        'toast.deleted': '상품을 삭제했습니다.',
        'toast.max': '상품은 최대 8개까지입니다.',
        'toast.exportJson': 'JSON 파일을 내보냈습니다.',
        'toast.exportCsv': 'CSV 파일을 내보냈습니다.',

        'csv.title': '2027 번들 가격 시트',
        'csv.preparedBy': '작성자',
        'csv.exported': '내보낸 시각',
        'csv.currency': '통화',
        'csv.platform': '플랫폼',
        'csv.goal': '월 목표 매출',
        'csv.discount': '번들 할인율 %',
        'csv.feePct': '플랫폼 수수료 %',
        'csv.feeFixed': '건당 고정 수수료',
        'csv.cost': '건당 비용',
        'csv.bundle': '번들',
        'csv.items': '번들 상품 수',
        'csv.singlesTotal': '단품 합계',
        'csv.bundlePrice': '번들 가격',
        'csv.savings': '절약액',
        'csv.discountPct': '할인율 %',
        'csv.feePerSale': '번들 건당 수수료',
        'csv.netPerSale': '번들 건당 순수익',
        'csv.marginPct': '마진율 %',
        'csv.salesToGoal': '목표 달성 필요 번들 건수 (월)',
        'csv.weekly': '주간 번들 건수',
        'csv.monthlyNet': '목표 달성 시 월 순수익',
        'csv.products': '상품',
        'csv.name': '상품',
        'csv.price': '단가',
        'csv.inBundle': '번들 포함',
        'csv.yes': '예',
        'csv.no': '아니오',
        'csv.tiers': '3단 가격',
        'csv.tier': '단계',
        'csv.offer': '구성',
        'csv.tierPrice': '가격',
        'csv.tierNet': '건당 순수익',
        'csv.tierMargin': '마진율 %',
        'csv.tierSales': '목표 건수',

        'res.kicker': '02 — 계속 보기',
        'res.title': '무료로 시작하고, <em>차분한 업그레이드</em>로 이어가세요.',
        'res.sub': '아래는 모두 실제 판매·운영 중인 냉수 스튜디오 자료입니다: 무료 브라우저 툴 01~09, 무료 검로드 스타터 3종($0+), LAUNCH50이 적용된 2027 올인원 번들($19.50)과 월간 예산·구독 감사 시스템($3.50), USD 8.90의 Etsy 7호 리스팅, 아마존에서 판매 중인 책 2종, 그리고 냉수스튜디오 Etsy 숍입니다.',
        'res.freeTitle': '무료 툴 & 스타터',
        'res.paidTitle': '디지털 가이드 · 50% 할인',
        'res.paidPill': '50% 할인',
        'res.booksTitle': '책 & 숍',
        'res.amazonHead': '판매 중 · 2',
        'res.amazonSub': 'Kindle 전자책 · 종이책',
        'res.etsyHead': '판매 중 · 7',
        'res.etsySub': '인쇄용 PDF 플래너 & 디지털 팩 — Share & Save 링크',
        'res.etsyNote': '더 많은 2027 플래너, 디지털 스티커 팩, 월페이퍼 세트가 같은 숍에 있습니다 — Share & Save 링크 하나로.',
        'res.viewAmazon': '아마존에서 보기',
        'res.viewEtsy': 'Etsy에서 보기',
        'res.viewEtsyShop': 'Etsy 숍 방문',

        'cta.tool': '무료 툴 열기',
        'cta.pack': '무료 팩 받기',

        'free1.badge': '허브 · 모두 한곳에',
        'free1.title': '냉수 스튜디오 2027 허브',
        'free1.desc': '모든 무료 툴, 가이드, 플래너, 스토어 링크를 한 장에.',
        'free1.cta': '허브 열기',
        'free2.badge': '무료 툴 01 · EN / 한',
        'free2.title': '2027 AI 프롬프트 빌더 & 주간 체크리스트',
        'free2.desc': '업무 프롬프트를 만들고 한 장 주간 집중 시트를 인쇄합니다.',
        'free3.badge': '무료 툴 02 · EN / 한',
        'free3.title': '2027 습관·목표 트래커 — A4 PDF',
        'free3.desc': '주간·월간·12주 습관 시트와 실시간 A4 미리보기, JSON / CSV 내보내기.',
        'free4.badge': '무료 툴 03 · EN / 한',
        'free4.title': '2027 주간 타임블록 & 회의 3줄 요약',
        'free4.desc': '08:00–20:00 주간을 블록으로 나누고 회의를 세 줄로 정리 — A4 한 장.',
        'free5.badge': '무료 툴 04 · EN / 한',
        'free5.title': '업무 메일·정중한 거절문 생성기',
        'free5.desc': '업무 상황 6가지와 톤 4가지 — 10초 만에 보낼 수 있는 제목·본문, 깔끔한 A4 편지.',
        'free6.badge': '무료 툴 05 · EN / 한',
        'free6.title': '90일 목표·OKR 로드맵',
        'free6.desc': '90일 분기, 목표 3개 × 핵심 결과 3개, 12주 간트 매트릭스, A4 한 장 인쇄.',
        'free7.badge': '무료 툴 06 · EN / 한',
        'free7.title': '2027 구독 감사·절약액 계산기',
        'free7.desc': '모든 구독을 나열하고 월·연 지출, 절약액, 카테고리 비중을 A4 한 장으로.',
        'free8.badge': '무료 툴 07 · EN / 한',
        'free8.title': '2027 회의 비용 & 아젠다 타이머',
        'free8.desc': '한 시간의 값을 매기세요: 회의당·월·연 비용, 실시간 초 단위 타이머와 타임박스 아젠다.',
        'free9.badge': '무료 툴 08 · EN / 한',
        'free9.title': '2027 딥워크·포모도로 타이머',
        'free9.desc': '25/5, 50/10, 90/20 또는 사용자 지정 집중 블록, Web Audio 알림음, 태그별 누적, 주간 차트, 방해 TOP 3.',
        'free10.badge': '무료 툴 09 · EN / 한',
        'free10.title': '2027 프리랜서·디지털 상품 ROI 계산기',
        'free10.desc': '월 목표 순수익을 건당 순수익, 마진율, 손익분기 건수, 매출 구성 차트와 3종 비교표로 바꿔 줍니다.',
        'free11.badge': '검로드 · $0+ · 무료 스타터',
        'free11.title': '2027 Monday Reset & 3줄 회의 요약 팩',
        'free11.desc': '12쪽 A4 인쇄물: 20분 Monday Reset, 주간 타임블록, 3줄 회의 요약, AI 프롬프트 5개.',
        'free12.badge': '검로드 · $0+ · 무료 스타터',
        'free12.title': '2027 90일 OKR & 분기 리뷰 팩',
        'free12.desc': '10쪽 A4 인쇄물: 90일 OKR 설계, 12주 간트 매트릭스, 주간 체크인 로그, 90일 차 회고.',
        'free13.badge': '검로드 · $0+ · 무료 스타터',
        'free13.title': '2027 딥워크 & 데일리 타임블록 팩',
        'free13.desc': '10쪽 A4 인쇄물: 일일 딥워크 블록, 주간 집중 지도, 방해 로그 — $0+ (추천 $3).',

        'paid.bundleFlag': '대표 번들 · 50% OFF',
        'paid.bundleSub': '6종 한 ZIP · $63 상당 · 영어',
        'paid.bundleDesc': '선반 전체를 한 번에: 2027 플래너, AI 프롬프트 30선, 세컨드 브레인 라이프 OS, Executive AI Prompt Bible, AI 글쓰기 가이드, 플래너 스티커 팩 — 번들 가격 $39 → $19.50.',
        'paid.bundleCta': '번들 받기',
        'paid.auditFlag': '가이드 9호 · 50% OFF',
        'paid.auditSub': '16쪽 A4 PDF + CSV 템플릿 3종 · 영어',
        'paid.auditDesc': '2027 월간 예산·구독 감사 시스템 전체본: 연간 대시보드, 월간 예산, 고정·변동·저축 항목, 유지·다운그레이드·해지 판정이 있는 구독 감사표, 부업 수입 기록, 그리고 Excel·Google Sheets·Notion용 CSV 템플릿 3종.',
        'paid.auditCta': '감사 시스템 받기',
        'paid.etsyFlag': 'Etsy 리스팅 · 7호',
        'paid.etsySub': '14쪽 A4 PDF + CSV 템플릿 3종 · USD 8.90 · 즉시 다운로드',
        'paid.etsyDesc': '2027 예산 시스템의 Etsy 에디션: 연간 대시보드, 월간 예산, 유지·다운그레이드·해지 판정이 있는 구독 감사표, 부업 수입 기록, CSV 템플릿 3종.',
        'paid.etsyCta': 'Etsy에서 보기',
        'paid.etsyOff': 'Etsy',
        'paid.etsyNote': 'Etsy 리스팅 · 인쇄용 PDF + CSV zip · USD 8.90 · Share & Save 링크',
        'paid.autoShort': '결제 시 자동 적용',
        'paid.allCta': '허브에서 전체 보기 →',

        'book.am1meta': '보고서·제안서·전략·회의를 위한 프롬프트 50선',
        'book.am2meta': '134쪽 · US Letter 8.5 × 11 · ASIN B0HX4LBDPH',
        'book.et7meta': '14쪽 · A4 · PDF + CSV 템플릿 3종',

        'band2.title': '위의 것은 모두 무료입니다. 가이드가 불을 밝혀 둡니다.',
        'band2.sub': '1회 구매, 즉시 다운로드 — LAUNCH50으로 50% 할인, 아래 링크에서 자동 적용됩니다.',
        'band2.cta': '허브에서 전체 상품 보기 →',

        'quiet.title': '조용한 모퉁이 — 냉수 스튜디오의 다른 것들',
        'quiet.hub': '무료 웹툴 허브 · aniag8043-debug.github.io',
        'quiet.etsy': 'Etsy 숍 · naengsustudio.etsy.com',
        'quiet.amazon1': '아마존 · Executive AI Prompt Bible',
        'quiet.amazon2': '아마존 · 2027 미니멀리스트 데일리 & 위클리 플래너',
        'quiet.bundle': '검로드 · 올인원 2027 번들 (LAUNCH50로 $19.50)',

        'footer.tagline': '차분한 2027 시스템 & 실용 AI 워크플로 — 한국에서 만듭니다. 무료 마이크로 툴, 노션 템플릿, 차분한 플래너를 한 선반에.',
        'footer.ai': '<strong>AI 활용 고지.</strong> 냉수 스튜디오의 툴, 템플릿, 글, 그리고 이 페이지는 AI 비서(Pickle AI assistant)의 도움으로 초안과 편집을 거쳤으며, 발행자가 지시하고 검토했습니다.',
        'footer.privacy': '프라이버시 중심 설계: 목표, 수수료, 상품, 할인은 이 브라우저의 로컬 저장소에만 남습니다. 계정도, 서버도, 추적도 없습니다.',
        'footer.made': '정성껏 — 그리고 조금의 AI와 함께 만들었습니다.'
      },
      platforms: {
        etsy:    { name: 'Etsy',      blurb: '거래 6.5% + 결제 3% + 리스팅·결제 건당 고정 수수료' },
        gumroad: { name: 'Gumroad',   blurb: '직접 판매 10% + 결제 2.9% + 건당 고정 카드 수수료' },
        kmong:   { name: '크몽',       blurb: '서비스 이용료 16.4%(70만원 이하) + 결제망 3.3% + 부가세 10% ≈ 21.7%' },
        kdp:     { name: 'Amazon KDP', blurb: '로열티 70% 구간 → 수수료 30% (전자책 $2.99~$9.99)' },
        custom:  { name: '직접 입력',   blurb: '플랫폼 수수료 0 — 요율을 직접 입력' }
      }
    }
  };

  /* ============================================================
   *  State
   * ============================================================ */
  var state = null;
  var saveTimer = null;
  var toastTimer = null;

  function blankState(lang) {
    return {
      lang: lang, currency: currencyOf(lang), currencyManual: false, isSample: true,
      preparedBy: '', platform: 'etsy',
      target: null, costPerSale: null, discountPct: 20,
      feePct: 0, feeFixed: 0, feeEdited: false,
      products: [], goodId: '', betterId: ''
    };
  }
  function setFeeFromPreset(s) {
    var p = FEE_PRESETS[s.currency][s.platform] || FEE_PRESETS.usd[s.platform];
    s.feePct = p.pct;
    s.feeFixed = p.fixed;
    s.feeEdited = false;
  }
  function fillSample(s, lang) {
    var d = DEFAULTS[lang] || DEFAULTS.en;
    s.lang = lang;
    s.currency = currencyOf(lang);
    s.currencyManual = false;
    s.isSample = true;
    s.platform = d.platform;
    s.target = d.target;
    s.costPerSale = d.cost;
    s.discountPct = d.discount;
    setFeeFromPreset(s);
    s.products = d.products.map(function (x) {
      return { id: makeId(), name: x.name, price: x.price, inBundle: true };
    });
    s.goodId = s.products[d.goodIdx].id;
    s.betterId = s.products[d.betterIdx].id;
    return s;
  }

  function detectLang() {
    try {
      var q = (location.search.match(/[?&]lang=(ko|en)\b/i) || [])[1];
      if (q) return q.toLowerCase();
    } catch (e) { /* ignore */ }
    var nav = (navigator.language || navigator.userLanguage || 'en').toLowerCase();
    return nav.indexOf('ko') === 0 ? 'ko' : 'en';
  }

  function sanitizeProduct(o) {
    if (!o || typeof o !== 'object') return null;
    return {
      id: (typeof o.id === 'string' && o.id) ? o.id.slice(0, 24) : makeId(),
      name: typeof o.name === 'string' ? o.name.slice(0, NAME_MAX) : '',
      price: sanitizeNum(o.price, 0, 1e10),
      inBundle: o.inBundle !== false
    };
  }

  function loadState() {
    var lang = detectLang();
    var raw = null;
    try { raw = localStorage.getItem(LS_KEY); } catch (e) { raw = null; }
    if (raw) {
      try {
        var o = JSON.parse(raw);
        if (o && typeof o === 'object') {
          var s = blankState(lang);
          if (o.lang === 'ko' || o.lang === 'en') s.lang = o.lang;
          s.currency = (o.currency === 'krw' || o.currency === 'usd') ? o.currency : currencyOf(s.lang);
          s.currencyManual = !!o.currencyManual;
          s.isSample = !!o.isSample;
          if (typeof o.preparedBy === 'string') s.preparedBy = o.preparedBy.slice(0, NAME_MAX);
          s.platform = PLATFORMS.indexOf(o.platform) >= 0 ? o.platform : 'etsy';
          s.target = sanitizeNum(o.target, 0, 1e12);
          s.costPerSale = sanitizeNum(o.costPerSale, 0, 1e10);
          s.discountPct = clamp(num(sanitizeNum(o.discountPct, 0, 70)), 0, 70);
          s.feePct = clamp(num(sanitizeNum(o.feePct, 0, 100)), 0, 100);
          s.feeFixed = num(sanitizeNum(o.feeFixed, 0, 1e10));
          s.feeEdited = !!o.feeEdited;
          if (Array.isArray(o.products)) {
            var list = [];
            for (var i = 0; i < Math.min(o.products.length, MAX_PRODUCTS); i++) {
              var p = sanitizeProduct(o.products[i]);
              if (p) list.push(p);
            }
            if (list.length) s.products = list;
          }
          if (!s.products.length) return fillSample(s, s.lang);
          s.goodId = typeof o.goodId === 'string' ? o.goodId : '';
          s.betterId = typeof o.betterId === 'string' ? o.betterId : '';
          fixTierRefs(s);
          return s;
        }
      } catch (e) { /* fall through to the first-visit example */ }
    }
    // First visit: pre-fill the localized example.
    return fillSample(blankState(lang), lang);
  }

  function fixTierRefs(s) {
    var st = s || state;
    var has = function (id) { return st.products.some(function (p) { return p.id === id; }); };
    if (!st.products.length) { st.goodId = ''; st.betterId = ''; return; }
    if (!has(st.goodId)) st.goodId = st.products[0].id;
    if (!has(st.betterId)) {
      var alt = null;
      for (var i = 0; i < st.products.length; i++) {
        if (st.products[i].id !== st.goodId) { alt = st.products[i]; break; }
      }
      st.betterId = (alt || st.products[0]).id;
    }
  }

  function saveState() {
    try {
      var copy = {
        lang: state.lang, currency: state.currency, currencyManual: state.currencyManual,
        isSample: state.isSample, preparedBy: state.preparedBy, platform: state.platform,
        target: state.target, costPerSale: state.costPerSale, discountPct: state.discountPct,
        feePct: state.feePct, feeFixed: state.feeFixed, feeEdited: state.feeEdited,
        products: state.products, goodId: state.goodId, betterId: state.betterId
      };
      localStorage.setItem(LS_KEY, JSON.stringify(copy));
    } catch (e) { /* storage may be blocked */ }
    markSaved();
  }
  function scheduleSave() {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(function () { saveTimer = null; saveState(); }, 250);
  }
  function markSaved() {
    var now = new Date();
    var hh = pad2(now.getHours()), mm = pad2(now.getMinutes());
    var ui = DICT[state.lang].ui;
    var el = $('#saveText');
    if (el) el.textContent = fill(ui['ed.savedAt'], { time: hh + ':' + mm });
  }

  /* ============================================================
   *  The math
   * ============================================================ */
  function unitMath(price) {
    var pct = clamp(num(state.feePct), 0, 100);
    var fixedFee = Math.max(0, num(state.feeFixed));
    var cost = Math.max(0, num(state.costPerSale));
    var target = Math.max(0, num(state.target));
    var p = Math.max(0, num(price));

    var fee = p * pct / 100 + fixedFee;
    var net = p - fee - cost;
    var valid = p > 0 && net > 0;
    var margin = p > 0 ? (net / p * 100) : 0;

    var units = null, weekly = null;
    if (valid) {
      units = target > 0 ? Math.ceil(target / p) : 0;
      weekly = units * 12 / 52;
    }
    return {
      price: p, fee: fee, net: net, margin: margin, valid: valid,
      units: units, weekly: weekly, target: target, cost: cost,
      pct: pct, fixedFee: fixedFee
    };
  }

  function roundBundlePrice(listTotal, discountPct) {
    var raw = listTotal * (1 - discountPct / 100);
    if (state.currency === 'krw') return Math.round(raw / 10) * 10;
    return Math.round(raw * 100) / 100;
  }

  function bundleCalc() {
    var ticked = state.products.filter(function (p) { return p.inBundle; });
    var items = ticked.filter(function (p) { return num(p.price) > 0; });
    var listTotal = 0;
    items.forEach(function (p) { listTotal += Math.max(0, num(p.price)); });
    var discount = clamp(num(state.discountPct), 0, 70);
    var bundlePrice = listTotal > 0 ? roundBundlePrice(listTotal, discount) : 0;
    var m = unitMath(bundlePrice);
    var savings = Math.round((listTotal - bundlePrice) * 100) / 100;

    var issue = null;
    if (!state.products.length) issue = 'noProducts';
    else if (!ticked.length) issue = 'noBundle';
    else if (!items.length) issue = 'noProducts';
    else if (!m.valid) issue = 'low';

    return {
      items: items, itemCount: items.length, listTotal: listTotal,
      discount: discount, bundlePrice: bundlePrice, savings: savings,
      fee: m.fee, net: m.net, margin: m.margin, valid: !issue, issue: issue,
      units: m.units, weekly: m.weekly
    };
  }

  function productById(id) {
    for (var i = 0; i < state.products.length; i++) {
      if (state.products[i].id === id) return state.products[i];
    }
    return null;
  }
  function productIndex(p) {
    for (var i = 0; i < state.products.length; i++) {
      if (state.products[i].id === p.id) return i;
    }
    return 0;
  }
  function productName(p) {
    var ui = DICT[state.lang].ui;
    return trimStr(p.name) || fill(ui['ed.productPlaceholder'], { n: productIndex(p) + 1 });
  }

  /* ============================================================
   *  i18n application (static page text)
   * ============================================================ */
  function applyLang() {
    var lang = state.lang;
    var ui = DICT[lang].ui;
    document.documentElement.lang = lang;
    document.title = ui['meta.title'];
    var md = $('#metaDesc');
    if (md) md.setAttribute('content', ui['meta.desc']);

    $$('[data-i18n]').forEach(function (el) {
      var k = el.getAttribute('data-i18n');
      if (ui[k] != null) el.textContent = ui[k];
    });
    $$('[data-i18n-html]').forEach(function (el) {
      var k = el.getAttribute('data-i18n-html');
      if (ui[k] != null) el.innerHTML = ui[k];
    });
    $$('[data-i18n-ph]').forEach(function (el) {
      var k = el.getAttribute('data-i18n-ph');
      if (ui[k] != null) el.setAttribute('placeholder', ui[k]);
    });
    $$('[data-i18n-aria]').forEach(function (el) {
      var k = el.getAttribute('data-i18n-aria');
      if (ui[k] != null) el.setAttribute('aria-label', ui[k]);
    });
    $$('.lang-toggle button').forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-lang') === lang ? 'true' : 'false');
    });
    $$('[data-platform]').forEach(function (b) {
      var p = b.getAttribute('data-platform');
      var pd = DICT[lang].platforms[p];
      if (!pd) return;
      var n = b.querySelector('.p-name'); if (n) n.textContent = pd.name;
      var bl = b.querySelector('.p-blurb'); if (bl) bl.textContent = pd.blurb;
      b.setAttribute('aria-label', pd.name + ' — ' + pd.blurb);
    });
    var st = $('#saveText');
    if (st) st.textContent = ui['ed.saved'];
  }

  function syncCurCodes() {
    var code = state.currency === 'krw' ? 'KRW' : 'USD';
    $$('[data-cur-code]').forEach(function (el) { el.textContent = code; });
    $$('.cur-toggle button').forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-cur') === state.currency ? 'true' : 'false');
    });
  }
  function syncPlatformUI() {
    $$('[data-platform]').forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-platform') === state.platform ? 'true' : 'false');
    });
    var fe = $('#feeEdited');
    if (fe) fe.hidden = !state.feeEdited;
  }

  function rebuildInputs() {
    var pi = $('#preparedInput'); if (pi) pi.value = state.preparedBy;
    var ti = $('#targetInput'); if (ti) ti.value = state.target == null ? '' : String(state.target);
    var fp = $('#feePctInput'); if (fp) fp.value = String(state.feePct);
    var ff = $('#feeFixedInput'); if (ff) ff.value = state.feeFixed == null ? '' : String(state.feeFixed);
    var ci = $('#costInput'); if (ci) ci.value = state.costPerSale == null ? '' : String(state.costPerSale);
    var di = $('#discountInput'); if (di) di.value = String(Math.round(num(state.discountPct)));

    var moneyStep = state.currency === 'usd' ? '0.01' : '10';
    var targetStep = state.currency === 'usd' ? '50' : '10000';
    if (ti) ti.setAttribute('step', targetStep);
    [ff, ci].forEach(function (el) { if (el) el.setAttribute('step', moneyStep); });

    syncCurCodes();
    syncPlatformUI();
  }

  /* ============================================================
   *  Product cards (controls)
   * ============================================================ */
  function productCalcText(p) {
    var ui = DICT[state.lang].ui;
    var t = unitMath(p.price);
    if (!t.valid) return ui['ed.prCalcInvalid'];
    return fill(ui['ed.prCalc'], { net: fmtMoney(t.net), units: fmtInt(t.units) });
  }
  function productCardHtml(p, i) {
    var ui = DICT[state.lang].ui;
    var n = i + 1;
    var curCode = state.currency === 'krw' ? 'KRW' : 'USD';
    var step = state.currency === 'usd' ? '0.01' : '10';
    var t = unitMath(p.price);
    var canDel = state.products.length > 1;
    var h = '';
    h += '<div class="sub-card prod-card' + (p.inBundle ? '' : ' is-off') + '" data-id="' + esc(p.id) + '">';
    h += '<div class="sub-head">'
      + '<span class="sub-idx" aria-hidden="true">' + pad2(n) + '</span>'
      + '<input class="text-input sub-name" type="text" maxlength="' + NAME_MAX + '" autocomplete="off" data-f="name" aria-label="' + esc(ui['ed.prNamePh'] + ' ' + n) + '" placeholder="' + esc(ui['ed.prNamePh']) + '" value="' + esc(p.name) + '">'
      + '<button class="icon-btn" type="button" data-act="del" aria-label="' + esc(fill(ui['ed.prDelAria'], { n: n })) + '" title="' + esc(ui['ed.prDelTitle']) + '"' + (canDel ? '' : ' disabled') + '>×</button>'
      + '</div>';
    h += '<div class="prod-grid">'
      + '<label class="fld"><span class="field-label">' + esc(ui['ed.prPrice']) + ' <span class="opt">' + esc(curCode) + '</span></span>'
      + '<input class="text-input" type="number" min="0" step="' + step + '" inputmode="decimal" data-f="price" aria-label="' + esc(ui['ed.prPrice'] + ' ' + n) + '" placeholder="0" value="' + esc(p.price == null ? '' : String(p.price)) + '"></label>'
      + '<label class="prod-bundle' + (p.inBundle ? ' is-on' : '') + '"><input type="checkbox" data-f="inBundle"' + (p.inBundle ? ' checked' : '') + '><span>' + esc(ui['ed.prBundle']) + '</span></label>'
      + '</div>';
    h += '<div class="sub-foot"><span class="sub-calc' + (t.valid ? '' : ' sc-invalid') + '" data-role="calc">' + esc(productCalcText(p)) + '</span></div>';
    h += '</div>';
    return h;
  }
  function syncProdCount() {
    var cnt = $('#prodCount'); if (cnt) cnt.textContent = state.products.length + ' / ' + MAX_PRODUCTS;
    var addBtn = $('#addProdBtn'); if (addBtn) addBtn.disabled = state.products.length >= MAX_PRODUCTS;
  }
  function rebuildProducts() {
    var list = $('#prodList');
    if (list) {
      var html = '';
      state.products.forEach(function (p, i) { html += productCardHtml(p, i); });
      list.innerHTML = html;
    }
    syncProdCount();
  }
  function updateProductCard(card, p) {
    var t = unitMath(p.price);
    var calc = $('[data-role="calc"]', card);
    if (calc) {
      calc.textContent = productCalcText(p);
      calc.classList.toggle('sc-invalid', !t.valid);
    }
    card.classList.toggle('is-off', !p.inBundle);
  }

  function rebuildTierSelects() {
    var ui = DICT[state.lang].ui;
    function build(sel, curId, fallbackIdx) {
      if (!sel) return;
      var html = '';
      state.products.forEach(function (p, i) {
        var nm = trimStr(p.name) || fill(ui['ed.productPlaceholder'], { n: i + 1 });
        html += '<option value="' + esc(p.id) + '">' + esc(nm + ' — ' + fmtMoney(p.price == null ? 0 : p.price)) + '</option>';
      });
      sel.innerHTML = html;
      var ok = state.products.some(function (p) { return p.id === curId; });
      if (!ok) curId = state.products.length ? state.products[Math.min(fallbackIdx, state.products.length - 1)].id : '';
      sel.value = curId;
      sel.disabled = !state.products.length;
      return curId;
    }
    state.goodId = build($('#goodSelect'), state.goodId, 0) || state.goodId;
    state.betterId = build($('#betterSelect'), state.betterId, 1) || state.betterId;
    fixTierRefs();
  }

  /* ============================================================
   *  The sheet (live preview + A4 print page)
   * ============================================================ */
  var CMP_COLORS = { singles: '#9a7434', bundle: '#3c4c37', goal: '#1c1c17' };

  function kpiHtml(label, val, sub, cls) {
    return '<div class="kpi' + (cls ? ' ' + cls : '') + '"><span class="kpi-label">' + esc(label) + '</span><span class="kpi-num">' + esc(val) + '</span>'
      + (sub != null ? '<span class="kpi-sub">' + esc(sub) + '</span>' : '') + '</div>';
  }

  function renderSheet() {
    var lang = state.lang;
    var ui = DICT[lang].ui;
    var b = bundleCalc();
    var plat = DICT[lang].platforms[state.platform] || DICT[lang].platforms.custom;
    var dInt = Math.round(b.discount);
    var h = '';

    h += '<header class="sheet-top">'
      + '<div class="sheet-brand"><span class="sheet-kicker">' + esc(ui['sheet.kicker']) + '</span><span class="sheet-tool">' + esc(ui['sheet.tool']) + '</span></div>'
      + '<div class="sheet-tags"><span class="sheet-tag">2027</span><span class="sheet-tag gold">' + esc(ui['sheet.tagLang'] + ' · ' + symOf(state.currency)) + '</span></div>'
      + '</header>';

    var prepared = trimStr(state.preparedBy);
    var platValue = plat.name + ' · ' + fill(ui['sheet.feeValue'], { pct: fmtPct(state.feePct), fixed: fmtMoney(state.feeFixed) });
    h += '<div class="sheet-by">'
      + '<span class="sb-item"><span class="k">' + esc(ui['sheet.preparedBy']) + '</span>'
      + (prepared ? '<span class="v">' + esc(prepared) + '</span>' : '<span class="v is-empty">' + esc(ui['sheet.preparedByPh']) + '</span>')
      + '</span>'
      + '<span class="sb-item"><span class="k">' + esc(ui['sheet.platform']) + '</span><span class="v">' + esc(platValue) + '</span></span>'
      + '<span class="sb-item"><span class="k">' + esc(ui['sheet.discount']) + '</span><span class="v">' + esc(dInt + '%') + '</span></span>'
      + '<span class="sb-item"><span class="k">' + esc(ui['sheet.date']) + '</span><span class="v">' + esc(fmtToday(lang)) + '</span></span>'
      + '</div>';

    /* --- KPIs --- */
    if (b.valid) {
      h += '<div class="sheet-kpis">'
        + kpiHtml(ui['sheet.kpiBundle'], fmtMoney(b.bundlePrice), fill(ui['sheet.kpiBundleSub'], { list: fmtMoney(b.listTotal), n: b.itemCount }))
        + kpiHtml(ui['sheet.kpiNet'], fmtMoney(b.net), fill(ui['sheet.kpiNetSub'], { m: fmtPct(b.margin) }))
        + kpiHtml(ui['sheet.kpiSales'], fmtInt(b.units), fill(ui['sheet.kpiSalesSub'], { weekly: fmtNum(b.weekly) }))
        + kpiHtml(ui['sheet.kpiSave'], fmtMoney(b.savings), fill(ui['sheet.kpiSaveSub'], { d: dInt }), 'kpi-save')
        + '</div>';
    } else {
      h += '<div class="sheet-kpis">'
        + kpiHtml(ui['sheet.kpiBundle'], '—', null)
        + kpiHtml(ui['sheet.kpiNet'], '—', null)
        + kpiHtml(ui['sheet.kpiSales'], '—', null)
        + kpiHtml(ui['sheet.kpiSave'], '—', null, 'kpi-save')
        + '</div>';
    }

    /* --- Invalid warning --- */
    if (!b.valid) {
      var msg = b.issue === 'noBundle' ? ui['sheet.invalidNoBundle']
        : (b.issue === 'low' ? ui['sheet.invalidLow'] : ui['sheet.invalidNoProducts']);
      h += '<div class="warn-line">' + esc(msg) + '</div>';
    }

    /* --- Inline SVG comparison chart --- */
    if (b.valid) {
      var goal = Math.max(0, num(state.target));
      var rows = [
        { key: 'singles', label: ui['sheet.cmpSingles'], val: b.listTotal },
        { key: 'bundle', label: ui['sheet.cmpBundle'], val: b.bundlePrice },
        { key: 'goal', label: ui['sheet.cmpGoal'], val: goal }
      ];
      var maxV = Math.max(b.listTotal, b.bundlePrice, goal, 1);
      var W = 600, svg = '';
      rows.forEach(function (r, i) {
        var y = 4 + i * 32;
        var w = Math.max(3, Math.round(r.val / maxV * W * 100) / 100);
        if (w > W) w = W;
        svg += '<rect x="0" y="' + y + '" width="' + W + '" height="22" rx="6" fill="#f0ebe0"></rect>'
          + '<rect x="0" y="' + y + '" width="' + w.toFixed(2) + '" height="22" rx="6" fill="' + CMP_COLORS[r.key] + '"><title>' + esc(r.label + ' · ' + fmtMoney(r.val)) + '</title></rect>';
      });
      h += '<section class="share-block">'
        + '<div class="share-head"><h3 class="share-title">' + esc(ui['sheet.cmpTitle']) + '</h3>'
        + '<span class="stack-note-sm">' + esc(ui['sheet.cmpNote']) + '</span></div>'
        + '<svg class="cmp-svg" viewBox="0 0 600 96" role="img" aria-label="' + esc(ui['sheet.cmpAria']) + '">' + svg + '</svg>'
        + '<ul class="cmp-legend">';
      rows.forEach(function (r) {
        h += '<li class="cmp-item">'
          + '<span class="cmp-dot" style="background:' + CMP_COLORS[r.key] + '" aria-hidden="true"></span>'
          + '<span class="cmp-name">' + esc(r.label) + '</span>'
          + '<span class="cmp-val">' + esc(fmtMoney(r.val)) + '</span>'
          + '</li>';
      });
      h += '</ul></section>';

      /* --- Assumptions line --- */
      h += '<div class="assume-line">'
        + '<span>' + esc(ui['sheet.assumeItems']) + ' <b>' + esc(String(b.itemCount)) + '</b></span>'
        + '<span>' + esc(ui['sheet.assumeDiscount']) + ' <b>' + esc(dInt + '%') + '</b></span>'
        + '<span>' + esc(ui['sheet.assumeFee']) + ' <b>' + esc(fill(ui['sheet.feeValue'], { pct: fmtPct(state.feePct), fixed: fmtMoney(state.feeFixed) })) + '</b></span>'
        + '<span>' + esc(ui['sheet.assumeCost']) + ' <b>' + esc(fmtMoney(state.costPerSale)) + '</b></span>'
        + '<span>' + esc(ui['sheet.assumeGoal']) + ' <b>' + esc(fmtMoney(goal)) + '</b></span>'
        + '</div>';
    }

    /* --- 3-tier pricing table (Good / Better / Best) --- */
    var goodP = productById(state.goodId) || state.products[0] || null;
    var betterP = productById(state.betterId) || state.products[1] || state.products[0] || null;
    var tierRows = [];
    if (goodP) {
      var g = unitMath(goodP.price);
      tierRows.push({ key: 'good', chip: ui['sheet.tierGood'], sub: ui['sheet.tierGoodSub'], name: productName(goodP), price: g.price, m: g, isBundle: false });
    }
    if (betterP) {
      var bt = unitMath(betterP.price);
      tierRows.push({ key: 'better', chip: ui['sheet.tierBetter'], sub: ui['sheet.tierBetterSub'], name: productName(betterP), price: bt.price, m: bt, isBundle: false });
    }
    var bm = { price: b.bundlePrice, fee: b.fee, net: b.net, margin: b.margin, valid: b.valid, units: b.units, weekly: b.weekly };
    tierRows.push({ key: 'best', chip: ui['sheet.tierBest'], sub: ui['sheet.tierBestSub'], name: ui['sheet.bundleName'], price: b.bundlePrice, m: bm, isBundle: true });

    var maxUnits = 0;
    tierRows.forEach(function (r) { if (r.m.valid && r.m.units != null && r.m.units > maxUnits) maxUnits = r.m.units; });

    h += '<section class="tier-block">'
      + '<div class="share-head"><h3 class="share-title">' + esc(ui['sheet.tierTitle']) + '</h3>'
      + '<span class="stack-note-sm">' + esc(ui['sheet.tierNote']) + '</span></div>'
      + '<p class="table-hint" aria-hidden="true">' + esc(ui['sheet.tableHint']) + '</p>'
      + '<div class="table-scroll"><table class="subtable tier-table"><thead><tr>'
      + '<th class="c-tier" scope="col">' + esc(ui['sheet.colTier']) + '</th>'
      + '<th scope="col">' + esc(ui['sheet.colOffer']) + '</th>'
      + '<th class="c-num" scope="col">' + esc(ui['sheet.colPrice']) + '</th>'
      + '<th class="c-num" scope="col">' + esc(ui['sheet.colNet']) + '</th>'
      + '<th class="c-num" scope="col">' + esc(ui['sheet.colSales']) + '</th>'
      + '</tr></thead><tbody>';

    tierRows.forEach(function (r) {
      var m = r.m;
      var barW = (m.valid && m.units != null && maxUnits > 0) ? Math.max(4, Math.round(m.units / maxUnits * 100)) : 0;
      var priceHtml, netHtml, salesHtml;
      if (r.isBundle) {
        priceHtml = m.valid ? esc(fmtMoney(r.price)) + '<span class="st-cat">' + esc(fill(ui['sheet.tierPriceOff'], { d: dInt, list: fmtMoney(b.listTotal) })) + '</span>' : '—';
      } else {
        priceHtml = m.valid ? esc(fmtMoney(r.price)) : '—';
      }
      if (m.valid) {
        netHtml = esc(fmtMoney(m.net)) + '<span class="st-cat">' + esc(fmtPct(m.margin) + '%') + '</span>';
        salesHtml = esc(fmtInt(m.units)) + '<span class="sc-bar" aria-hidden="true"><span style="width:' + barW + '%"></span></span>';
      } else {
        netHtml = '—';
        salesHtml = '—';
      }
      h += '<tr>'
        + '<td class="c-tier"><span class="tier-chip tier-' + r.key + '">' + esc(r.chip) + '</span></td>'
        + '<td><span class="st-name">' + esc(r.name) + (r.isBundle && m.valid ? '<span class="best-chip">' + esc(ui['sheet.bestChip']) + '</span>' : '') + '</span><span class="st-cat">' + esc(r.isBundle ? fill(ui['sheet.includesBundle'], { n: b.itemCount, list: fmtMoney(b.listTotal) }) : ui['sheet.includesSingle']) + '</span></td>'
        + '<td class="c-num">' + priceHtml + '</td>'
        + '<td class="c-num">' + netHtml + '</td>'
        + '<td class="c-num">' + salesHtml + '</td>'
        + '</tr>';
    });
    h += '</tbody></table></div></section>';

    /* --- Products in this sheet --- */
    h += '<section class="prod-block">'
      + '<div class="share-head"><h3 class="share-title">' + esc(ui['sheet.productsTitle']) + '</h3>'
      + '<span class="stack-note-sm">' + esc(state.products.length + ' / ' + MAX_PRODUCTS) + '</span></div>';
    if (!state.products.length) {
      h += '<p class="sc-empty">' + esc(ui['sheet.productsEmpty']) + '</p>';
    } else {
      h += '<div class="table-scroll"><table class="subtable prod-table"><thead><tr>'
        + '<th class="c-no" scope="col">' + esc(ui['sheet.colNo']) + '</th>'
        + '<th scope="col">' + esc(ui['sheet.colProduct']) + '</th>'
        + '<th class="c-num" scope="col">' + esc(ui['sheet.colPrice']) + '</th>'
        + '<th class="c-inb" scope="col">' + esc(ui['sheet.colInBundle']) + '</th>'
        + '</tr></thead><tbody>';
      state.products.forEach(function (p, i) {
        var nm = trimStr(p.name);
        h += '<tr>'
          + '<td class="c-no">' + pad2(i + 1) + '</td>'
          + '<td><span class="st-name' + (nm ? '' : ' is-placeholder') + '">' + esc(nm || fill(ui['ed.productPlaceholder'], { n: i + 1 })) + '</span></td>'
          + '<td class="c-num">' + (p.price == null ? '—' : esc(fmtMoney(p.price))) + '</td>'
          + '<td class="c-inb">' + (p.inBundle
            ? '<span class="u-chip">' + esc(ui['sheet.inYes']) + '</span>'
            : '<span class="u-chip u-off">' + esc(ui['sheet.inNo']) + '</span>') + '</td>'
          + '</tr>';
      });
      h += '</tbody><tfoot>'
        + '<tr><td colspan="2" class="t-label">' + esc(fill(ui['sheet.productsTotal'], { n: b.itemCount })) + '</td>'
        + '<td class="c-num">' + esc(fmtMoney(b.listTotal)) + '</td><td></td></tr>'
        + '<tr><td colspan="2" class="t-label">' + esc(fill(ui['sheet.productsBundle'], { d: dInt })) + '</td>'
        + '<td class="c-num">' + esc(b.valid ? fmtMoney(b.bundlePrice) : '—') + '</td><td></td></tr>'
        + '</tfoot></table></div>';
    }
    h += '</section>';

    /* --- Summary line --- */
    if (b.valid) {
      h += '<div class="sheet-saveline"><span class="ss-mark" aria-hidden="true">→</span><span>'
        + fill(ui['sheet.summary'], {
          n: b.itemCount,
          list: esc(fmtMoney(b.listTotal)),
          bundle: esc(fmtMoney(b.bundlePrice)),
          savings: esc(fmtMoney(b.savings)),
          d: dInt,
          platform: esc(plat.name),
          cost: esc(fmtMoney(state.costPerSale)),
          net: esc(fmtMoney(b.net)),
          m: esc(fmtPct(b.margin)),
          units: esc(fmtInt(b.units)),
          goal: esc(fmtMoney(state.target)),
          weekly: esc(fmtNum(b.weekly))
        })
        + '</span></div>';
    }

    h += '<footer class="sheet-foot"><span>Naengsu Studio · ' + esc(ui['sheet.foot']) + '</span><span>aniag8043-debug.github.io/bundle-pricing-lab</span></footer>';

    var inner = $('#sheetInner');
    if (inner) inner.innerHTML = h;
  }

  function updateStats() {
    var b = bundleCalc();
    var sb = $('#statBundle'); if (sb) sb.textContent = b.valid ? fmtMoney(b.bundlePrice) : '—';
    var sn = $('#statNet'); if (sn) sn.textContent = b.valid ? fmtMoney(b.net) : '—';
    var ss = $('#statSales'); if (ss) ss.textContent = b.valid ? fmtInt(b.units) : '—';
  }
  function updatePreviewMeta() {
    var el = $('#previewMeta');
    if (!el) return;
    var ui = DICT[state.lang].ui;
    var b = bundleCalc();
    if (b.valid) {
      el.textContent = fill(ui['prev.meta'], { price: fmtMoney(b.bundlePrice), units: fmtInt(b.units), net: fmtMoney(b.net) });
    } else {
      el.textContent = '—';
    }
  }
  function updateDiscountUI() {
    var ui = DICT[state.lang].ui;
    var b = bundleCalc();
    var dv = $('#discVal'); if (dv) dv.textContent = Math.round(num(state.discountPct)) + '%';
    var dp = $('#discPreview');
    if (dp) dp.textContent = b.listTotal > 0 ? fill(ui['f.discPreview'], { list: fmtMoney(b.listTotal), bundle: fmtMoney(b.bundlePrice) }) : '—';
    var di = $('#discountInput'); if (di && String(di.value) !== String(Math.round(num(state.discountPct)))) di.value = String(Math.round(num(state.discountPct)));
  }
  function renderAll() {
    renderSheet();
    updateStats();
    updatePreviewMeta();
    updateDiscountUI();
    syncProdCount();
    syncPlatformUI();
  }

  /* ============================================================
   *  Actions
   * ============================================================ */
  function toast(msg) {
    var el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2400);
  }

  function applyPlatform(id) {
    if (PLATFORMS.indexOf(id) < 0) return;
    state.platform = id;
    setFeeFromPreset(state);
    rebuildInputs();
    rebuildProducts();
    renderAll();
    saveState();
    toast(fill(DICT[state.lang].ui['toast.platform'], { name: DICT[state.lang].platforms[id].name }));
  }

  function addProduct() {
    var ui = DICT[state.lang].ui;
    if (state.products.length >= MAX_PRODUCTS) { toast(ui['toast.max']); return; }
    var wasLen = state.products.length;
    var np = { id: makeId(), name: '', price: null, inBundle: true };
    state.products.push(np);
    if (wasLen >= 1 && state.betterId === state.goodId) state.betterId = np.id;
    state.isSample = false;
    fixTierRefs();
    rebuildProducts();
    rebuildTierSelects();
    renderAll();
    saveState();
    var cards = $$('#prodList .prod-card');
    var last = cards[cards.length - 1];
    if (last) { var inp = last.querySelector('.sub-name'); if (inp) inp.focus(); }
  }

  function removeProduct(id) {
    var ui = DICT[state.lang].ui;
    if (state.products.length <= 1) return;
    var i = -1;
    for (var k = 0; k < state.products.length; k++) { if (state.products[k].id === id) { i = k; break; } }
    if (i < 0) return;
    state.products.splice(i, 1);
    state.isSample = false;
    fixTierRefs();
    rebuildProducts();
    rebuildTierSelects();
    renderAll();
    saveState();
    toast(ui['toast.deleted']);
  }

  function resetAll() {
    var ui = DICT[state.lang].ui;
    if (!window.confirm(ui['ed.resetAsk'])) return;
    var keepName = state.preparedBy;
    fillSample(state, state.lang);
    state.preparedBy = keepName;
    rebuildInputs();
    rebuildProducts();
    rebuildTierSelects();
    applyLang();
    renderAll();
    saveState();
    toast(ui['ed.resetToast']);
  }

  function setCurrency(c) {
    if (c !== 'usd' && c !== 'krw') return;
    if (state.currency === c) return;
    var old = state.currency;
    state.currency = c;
    state.currencyManual = true;
    state.isSample = false;
    state.target = convertAmount(state.target, old, c);
    state.costPerSale = convertAmount(state.costPerSale, old, c);
    state.feeFixed = convertAmount(state.feeFixed, old, c);
    state.products.forEach(function (p) { p.price = convertAmount(p.price, old, c); });
    rebuildInputs();
    rebuildProducts();
    rebuildTierSelects();
    renderAll();
    saveState();
  }

  function setLang(l) {
    if (l !== 'en' && l !== 'ko') return;
    if (state.lang === l) return;
    state.lang = l;
    if (!state.currencyManual) {
      var newCur = currencyOf(l);
      if (newCur !== state.currency) {
        if (state.isSample) {
          var keepName = state.preparedBy;
          fillSample(state, l);
          state.preparedBy = keepName;
          applyLang();
          rebuildInputs();
          rebuildProducts();
          rebuildTierSelects();
          renderAll();
          saveState();
          return;
        }
        var old = state.currency;
        state.currency = newCur;
        state.target = convertAmount(state.target, old, newCur);
        state.costPerSale = convertAmount(state.costPerSale, old, newCur);
        state.feeFixed = convertAmount(state.feeFixed, old, newCur);
        state.products.forEach(function (p) { p.price = convertAmount(p.price, old, newCur); });
      }
    }
    applyLang();
    rebuildInputs();
    rebuildProducts();
    rebuildTierSelects();
    renderAll();
    saveState();
  }

  /* ============================================================
   *  Export (JSON / CSV) — pure browser Blob download
   * ============================================================ */
  function download(name, text, mime) {
    try {
      var blob = new Blob([text], { type: mime });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url; a.download = name; a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () {
        if (a.parentNode) a.parentNode.removeChild(a);
        URL.revokeObjectURL(url);
      }, 600);
    } catch (e) { /* ignore */ }
  }
  function exportBaseName() {
    var dt = new Date();
    return 'bundle-pricing-lab-' + dt.getFullYear() + '-' + pad2(dt.getMonth() + 1) + '-' + pad2(dt.getDate());
  }

  function exportJson() {
    var ui = DICT[state.lang].ui;
    var b = bundleCalc();
    var goodP = productById(state.goodId) || state.products[0] || null;
    var betterP = productById(state.betterId) || state.products[1] || state.products[0] || null;
    var tiers = [];
    if (goodP) {
      var g = unitMath(goodP.price);
      tiers.push(tierJson('good', productName(goodP), g.price, g));
    }
    if (betterP) {
      var bt = unitMath(betterP.price);
      tiers.push(tierJson('better', productName(betterP), bt.price, bt));
    }
    tiers.push(tierJson('best', ui['sheet.bundleName'], b.bundlePrice, { fee: b.fee, net: b.net, margin: b.margin, valid: b.valid, units: b.units }));

    var payload = {
      tool: 'Naengsu Studio · 2027 Bundle Pricing Lab — 3-Tier Pricing & Bundle Discount Calculator',
      version: 1,
      exportedAt: new Date().toISOString(),
      language: state.lang,
      currency: state.currency === 'krw' ? 'KRW' : 'USD',
      exchangeRate: { krwPerUsd: RATE_KRW },
      preparedBy: state.preparedBy,
      platform: state.platform,
      platformLabel: (DICT[state.lang].platforms[state.platform] || {}).name || state.platform,
      assumptions: {
        monthlyRevenueGoal: state.target,
        platformFeePct: state.feePct,
        fixedFeePerSale: state.feeFixed,
        costPerSale: state.costPerSale,
        bundleDiscountPct: state.discountPct
      },
      bundle: {
        name: ui['sheet.bundleName'],
        achievable: b.valid,
        itemCount: b.itemCount,
        items: b.items.map(function (p) { return { name: p.name, price: p.price }; }),
        singlesTotal: round2(b.listTotal),
        bundlePrice: round2(b.bundlePrice),
        savings: round2(b.savings),
        discountPct: b.discount,
        feePerSale: round2(b.fee),
        netPerSale: round2(b.net),
        marginPct: round2(b.margin),
        salesToGoalPerMonth: b.units,
        weeklySales: b.weekly == null ? null : round2(b.weekly),
        monthlyNetAtGoal: b.units == null ? null : round2(b.units * b.net)
      },
      tiers: tiers,
      products: state.products.map(function (p, i) {
        return { index: i + 1, name: p.name, price: p.price, inBundle: !!p.inBundle };
      })
    };
    download(exportBaseName() + '.json', JSON.stringify(payload, null, 2), 'application/json;charset=utf-8');
    toast(ui['toast.exportJson']);
  }
  function tierJson(tier, name, price, m) {
    return {
      tier: tier, product: name, price: price,
      achievable: !!m.valid,
      feePerSale: round2(m.fee), netPerSale: round2(m.net), marginPct: round2(m.margin),
      salesToGoal: m.units == null ? null : m.units
    };
  }

  function csvCell(v) {
    var s = v == null ? '' : String(v);
    if (/[",\r\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  }
  function buildCsv() {
    var ui = DICT[state.lang].ui;
    var b = bundleCalc();
    var goodP = productById(state.goodId) || state.products[0] || null;
    var betterP = productById(state.betterId) || state.products[1] || state.products[0] || null;
    var rows = [];
    rows.push([ui['csv.title']]);
    rows.push([ui['csv.preparedBy'], state.preparedBy]);
    rows.push([ui['csv.exported'], new Date().toISOString()]);
    rows.push([ui['csv.currency'], state.currency === 'krw' ? 'KRW' : 'USD']);
    rows.push([ui['csv.platform'], (DICT[state.lang].platforms[state.platform] || {}).name || state.platform]);
    rows.push([]);
    rows.push([ui['csv.goal'], state.target == null ? '' : state.target]);
    rows.push([ui['csv.discount'], state.discountPct]);
    rows.push([ui['csv.feePct'], state.feePct]);
    rows.push([ui['csv.feeFixed'], state.feeFixed == null ? '' : state.feeFixed]);
    rows.push([ui['csv.cost'], state.costPerSale == null ? '' : state.costPerSale]);
    rows.push([]);
    rows.push([ui['csv.bundle']]);
    rows.push([ui['csv.items'], b.itemCount]);
    rows.push([ui['csv.singlesTotal'], round2(b.listTotal)]);
    rows.push([ui['csv.bundlePrice'], round2(b.bundlePrice)]);
    rows.push([ui['csv.savings'], round2(b.savings)]);
    rows.push([ui['csv.discountPct'], b.discount]);
    rows.push([ui['csv.feePerSale'], b.valid ? round2(b.fee) : '']);
    rows.push([ui['csv.netPerSale'], b.valid ? round2(b.net) : '']);
    rows.push([ui['csv.marginPct'], b.valid ? round2(b.margin) : '']);
    rows.push([ui['csv.salesToGoal'], b.units == null ? '' : b.units]);
    rows.push([ui['csv.weekly'], b.weekly == null ? '' : round2(b.weekly)]);
    rows.push([ui['csv.monthlyNet'], b.units == null ? '' : round2(b.units * b.net)]);
    rows.push([]);
    rows.push([ui['csv.products']]);
    rows.push([ui['csv.name'], ui['csv.price'], ui['csv.inBundle']]);
    state.products.forEach(function (p) {
      rows.push([p.name, p.price == null ? '' : p.price, p.inBundle ? ui['csv.yes'] : ui['csv.no']]);
    });
    rows.push([]);
    rows.push([ui['csv.tiers']]);
    rows.push([ui['csv.tier'], ui['csv.offer'], ui['csv.tierPrice'], ui['csv.tierNet'], ui['csv.tierMargin'], ui['csv.tierSales']]);
    if (goodP) {
      var g = unitMath(goodP.price);
      rows.push(['good', productName(goodP), g.price, g.valid ? round2(g.net) : '', g.valid ? round2(g.margin) : '', g.units == null ? '' : g.units]);
    }
    if (betterP) {
      var bt = unitMath(betterP.price);
      rows.push(['better', productName(betterP), bt.price, bt.valid ? round2(bt.net) : '', bt.valid ? round2(bt.margin) : '', bt.units == null ? '' : bt.units]);
    }
    rows.push(['best', ui['sheet.bundleName'], b.bundlePrice, b.valid ? round2(b.net) : '', b.valid ? round2(b.margin) : '', b.units == null ? '' : b.units]);
    return '\uFEFF' + rows.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n') + '\r\n';
  }
  function exportCsv() {
    download(exportBaseName() + '.csv', buildCsv(), 'text/csv;charset=utf-8');
    toast(DICT[state.lang].ui['toast.exportCsv']);
  }

  /* ============================================================
   *  Events
   * ============================================================ */
  function onMainInput(e) {
    var el = e && e.target;
    var id = el && el.id;
    state.isSample = false;
    if (id === 'targetInput') {
      state.target = parseInput(el.value, 1e12);
    } else if (id === 'feePctInput') {
      var v = parseInput(el.value, 100);
      state.feePct = v == null ? 0 : v;
      state.feeEdited = true;
    } else if (id === 'feeFixedInput') {
      state.feeFixed = parseInput(el.value, 1e10);
      state.feeEdited = true;
    } else if (id === 'costInput') {
      state.costPerSale = parseInput(el.value, 1e10);
    }
    syncPlatformUI();
    renderSheet();
    updateStats();
    updatePreviewMeta();
    scheduleSave();
  }

  function onDiscountInput(e) {
    var v = parseInt(e.target.value, 10);
    state.discountPct = clamp(isFinite(v) ? v : 0, 0, 70);
    state.isSample = false;
    updateDiscountUI();
    renderSheet();
    updateStats();
    updatePreviewMeta();
    scheduleSave();
  }

  function onProdListInput(e) {
    var t = e.target;
    if (!t || !t.getAttribute) return;
    var f = t.getAttribute('data-f');
    if (f === 'inBundle') return; // handled on change
    if (!f) return;
    var card = t.closest ? t.closest('.prod-card') : null;
    if (!card) return;
    var p = productById(card.getAttribute('data-id'));
    if (!p) return;
    if (f === 'name') p.name = String(t.value || '').slice(0, NAME_MAX);
    else if (f === 'price') p.price = parseInput(t.value, 1e10);
    else return;
    state.isSample = false;
    updateProductCard(card, p);
    // keep the Good / Better dropdown labels in sync when a name or price changes
    syncTierSelectLabels();
    renderSheet();
    updateStats();
    updatePreviewMeta();
    scheduleSave();
  }

  function syncTierSelectLabels() {
    var ui = DICT[state.lang].ui;
    ['goodSelect', 'betterSelect'].forEach(function (id) {
      var sel = $('#' + id);
      if (!sel) return;
      var cur = sel.value;
      state.products.forEach(function (p, i) {
        var opt = sel.options[i];
        if (!opt) return;
        var nm = trimStr(p.name) || fill(ui['ed.productPlaceholder'], { n: i + 1 });
        opt.textContent = nm + ' — ' + fmtMoney(p.price == null ? 0 : p.price);
      });
      sel.value = cur;
    });
  }

  function onProdListChange(e) {
    var t = e.target;
    if (!t || !t.getAttribute) return;
    if (t.getAttribute('data-f') !== 'inBundle') return;
    var card = t.closest ? t.closest('.prod-card') : null;
    if (!card) return;
    var p = productById(card.getAttribute('data-id'));
    if (!p) return;
    p.inBundle = !!t.checked;
    state.isSample = false;
    var label = t.closest('.prod-bundle');
    if (label) label.classList.toggle('is-on', p.inBundle);
    card.classList.toggle('is-off', !p.inBundle);
    renderSheet();
    updateStats();
    updatePreviewMeta();
    updateDiscountUI();
    scheduleSave();
  }

  function onProdListClick(e) {
    var t = e.target.closest ? e.target.closest('[data-act="del"]') : null;
    if (!t) return;
    if (t.disabled) return;
    var card = t.closest('.prod-card');
    if (!card) return;
    removeProduct(card.getAttribute('data-id'));
  }

  function init() {
    state = loadState();

    applyLang();
    rebuildInputs();
    rebuildProducts();
    rebuildTierSelects();
    renderAll();

    // top-level inputs
    var pi = $('#preparedInput');
    if (pi) pi.addEventListener('input', function () {
      state.preparedBy = pi.value.slice(0, NAME_MAX);
      renderSheet();
      scheduleSave();
    });
    ['#targetInput', '#feePctInput', '#feeFixedInput', '#costInput'].forEach(function (sel) {
      var el = $(sel);
      if (el) el.addEventListener('input', onMainInput);
    });
    var di = $('#discountInput');
    if (di) {
      di.addEventListener('input', onDiscountInput);
      di.addEventListener('change', onDiscountInput);
    }

    // language toggle
    $$('.lang-toggle button').forEach(function (b) {
      b.addEventListener('click', function () { setLang(b.getAttribute('data-lang')); });
    });
    // currency toggle
    $$('.cur-toggle button').forEach(function (b) {
      b.addEventListener('click', function () { setCurrency(b.getAttribute('data-cur')); });
    });
    // platform presets
    $$('#platformGrid [data-platform]').forEach(function (b) {
      b.addEventListener('click', function () { applyPlatform(b.getAttribute('data-platform')); });
    });
    // products
    var list = $('#prodList');
    if (list) {
      list.addEventListener('input', onProdListInput);
      list.addEventListener('change', onProdListChange);
      list.addEventListener('click', onProdListClick);
    }
    var addBtn = $('#addProdBtn');
    if (addBtn) addBtn.addEventListener('click', addProduct);
    // tier selects
    var gs = $('#goodSelect');
    if (gs) gs.addEventListener('change', function () { state.goodId = gs.value; state.isSample = false; renderSheet(); scheduleSave(); });
    var bs = $('#betterSelect');
    if (bs) bs.addEventListener('change', function () { state.betterId = bs.value; state.isSample = false; renderSheet(); scheduleSave(); });

    var resetBtn = $('#resetBtn');
    if (resetBtn) resetBtn.addEventListener('click', resetAll);

    // export + print
    var ej = $('#exportJsonBtn'); if (ej) ej.addEventListener('click', exportJson);
    var ec = $('#exportCsvBtn'); if (ec) ec.addEventListener('click', exportCsv);
    var pb = $('#printBtn'); if (pb) pb.addEventListener('click', function () { window.print(); });
    var hpb = $('#heroPrintBtn'); if (hpb) hpb.addEventListener('click', function () { window.print(); });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
