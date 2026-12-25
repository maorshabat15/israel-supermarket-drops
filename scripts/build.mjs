// node scripts/build.mjs   Builds the static site in dist/ from data/drops.json. No dependencies.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { active, CATEGORIES, shopLinks, todayIL, validate } from '../src/deals.mjs';

export const SITE = 'https://maorshabat15.github.io/israel-supermarket-drops'; const REPO = 'https://github.com/maorshabat15/israel-supermarket-drops';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'); const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const ils = (n) => `${Number(n).toFixed(2)}\u00a0₪`; const he = (iso) => iso.split('-').reverse().join('.');
const TOP = { slug: 'top-50-percent-drops', name: '50% ומעלה', title: 'מוצרים ב-50% ומעלה מתחת לשוק, היום', h1: 'צניחות של 50% ומעלה', desc: 'מוצרי סופר שנמכרים היום ברשת אחת בחצי מהמחיר המקובל ברשתות או פחות. מתעדכן כל בוקר מקובצי שקיפות המחירים.', intro: 'רק מוצרים שמחירם היום הוא חצי מהחציון ברשתות או פחות. ככל שהפער גדול יותר, כך חשוב יותר לבדוק שהמבצע בתוקף בסניף שלכם.' };

export function build({ data, affiliates, today = todayIL(), dist = path.join(ROOT, 'dist') }) {
  validate(data); const deals = active(data, today);
  fs.rmSync(dist, { recursive: true, force: true }); const write = (f, s) => { const p = path.join(dist, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s); };
  const asset = (n) => { const s = read(`src/${n}`); const out = `assets/${n.replace('.', `.${crypto.createHash('sha256').update(s).digest('hex').slice(0, 10)}.`)}`; write(out, s); return out; };
  const css = asset('site.css'); const js = asset('site.js'); const key = read('src/indexnow-key.txt').trim();
  const checked = new Intl.DateTimeFormat('he-IL', { timeZone: 'Asia/Jerusalem', dateStyle: 'short', timeStyle: 'short' }).format(new Date(data.checkedAt));
  const anyPaid = Object.values(affiliates).some((v) => v?.enabled && v?.affiliate);

  const reach = (d) => `תקף ב-${d.branches} מתוך ${d.chainBranches} סניפי הרשת שנבדקו`;
  const terms = (d) => [d.minQty > 1 ? `בקניית ${d.minQty} יחידות ב-${ils(d.payTotal)}` : '', d.maxQty ? `עד ${d.maxQty} ללקוח` : '', d.promoEnds ? `המבצע עד ${he(d.promoEnds)}` : 'מחיר מדף'].filter(Boolean).join(' · ');
  const card = (d, url) => {
    const share = `${d.name}\n${ils(d.price)}${d.minQty > 1 ? ` ליחידה (בקניית ${d.minQty})` : ''}, רשת ${d.chain}\n${Math.round(d.dropPct)}% מתחת למחיר החציוני ב-${d.chains} רשתות\n${reach(d)}. המחיר הקובע הוא בסניף ובקופה.\n${url}#p-${d.barcode}`;
    const links = ['pharm-hygiene', 'cleaning-home'].includes(d.category) ? shopLinks(d.name, affiliates) : [];
    return `<li class="deal" id="p-${d.barcode}" data-ends="${d.promoEnds ?? ''}"><p class="chain">${esc(d.chain)}</p><h3>${esc(d.name)}</h3><p class="ended-note" hidden>המבצע הסתיים</p>
<p class="price"><b>${ils(d.price)}</b><span>${Math.round(d.dropPct)}% מתחת לחציון</span></p>
<p class="cmp">${d.minQty > 1 ? 'מחיר ליחידה. ' : ''}החציון ב-${d.chains} רשתות: ${ils(d.marketMedian)}. הממוצע ברשת הזאת ב-30 הימים האחרונים: ${ils(d.avg30)}.</p>
<p class="terms">${esc(terms(d))}</p><p class="reach">${reach(d)}</p>
<p class="file">קובץ ${d.kind === 'promo' ? 'המבצעים' : 'המחירים'} של הרשת${d.file ? ` פורסם ב-<time datetime="${d.file.date}T${d.file.time}">${he(d.file.date)}, ${d.file.time}</time>` : ` מתאריך ${he(data.dataDate)}`}. המחיר הקובע הוא המחיר בסניף ובקופה.</p>
<div class="acts"><a class="btn wa" href="https://wa.me/?text=${encodeURIComponent(share)}" target="_blank" rel="noopener">שתף דיל בוואטסאפ</a>${links.length ? `<p class="more">${links.map((l) => `<a href="${esc(l.url)}" target="_blank" rel="${l.paid ? 'sponsored ' : ''}nofollow noopener">בדיקת מחיר ב-${l.label}${l.paid ? ' (קישור שותפים)' : ''}</a>`).join('')}</p>` : ''}</div></li>`;
  };
  const offer = (d, i, url) => ({ '@type': 'ListItem', position: i + 1, item: { '@type': 'Product', name: d.name, gtin13: d.barcode.padStart(13, '0'), url: `${url}#p-${d.barcode}`, offers: { '@type': 'Offer', url: `${url}#p-${d.barcode}`, price: Number(d.payTotal).toFixed(2), priceCurrency: 'ILS', ...(d.minQty > 1 ? { eligibleQuantity: { '@type': 'QuantitativeValue', minValue: d.minQty, unitCode: 'C62' } } : {}), ...(d.promoEnds ? { priceValidUntil: d.promoEnds } : {}), areaServed: 'IL', seller: { '@type': 'Organization', name: d.chain }, description: `${reach(d)}. ${terms(d)}` } } });

  const tabs = [['', 'כל הצניחות'], [TOP.slug, TOP.name], ...Object.entries(CATEGORIES).filter(([, c]) => c.title).map(([s, c]) => [s, c.name])];
  const page = ({ slug, title, desc, h1, intro, list, groups, index = true }) => {
    const url = `${SITE}/${slug ? `${slug}/` : ''}`; const up = index ? (slug ? '../' : './') : '/israel-supermarket-drops/';
    const ld = index ? { '@context': 'https://schema.org', '@graph': [
      { '@type': 'ItemList', name: h1, url, dateModified: data.checkedAt, numberOfItems: list.length, itemListElement: list.map((d, i) => offer(d, i, url)) },
      slug ? { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'צניחות מחיר בסופר', item: `${SITE}/` }, { '@type': 'ListItem', position: 2, name: h1, item: url }] } : { '@type': 'WebSite', name: 'צניחות מחיר בסופר', url, inLanguage: 'he' },
    ] } : null;
    const grid = (l) => `<ul class="grid">${l.map((d) => card(d, url)).join('\n')}</ul>`;
    const main = !index ? `<h1>${h1}</h1><p>${intro}</p>` : `<h1>${esc(h1)}</h1><p class="lead">${esc(intro)}</p>
<p class="fresh">${list.length ? `${list.length} מוצרים. ` : ''}נבדק ב-${checked}, לפי קובצי שקיפות המחירים של הרשתות מתאריך ${he(data.dataDate)}.</p>
<p id="stale" class="note" hidden>הנתונים בעמוד לא עודכנו ביומיים האחרונים. בדקו את המחיר בסניף לפני שיוצאים.</p><p id="gone" class="note" hidden>הדיל שחיפשתם כבר לא ברשימה. אלה הצניחות העדכניות.</p>
${list.length ? (groups ?? [[null, list]]).map(([h, l]) => (l.length ? `${h ? `<h2>${esc(h)}</h2>` : ''}${grid(l)}` : '')).join('') : '<p class="note">היום אין בקטגוריה הזאת מוצרים שעומדים בכללים. <a href="../">לכל צניחות המחיר</a></p>'}
<section class="basket"><h2>מוצר אחד זול לא אומר שכל הסל זול</h2><p>PriceWise משווה את כל רשימת הקניות שלכם בין הסניפים שבאזור.</p><a class="btn" href="https://pricewiseil.com">השוו את כל הסל באזורכם ב-PriceWise</a></section>
<section><h2>איך מוצר נכנס לרשימה</h2><ul class="plain"><li>המחיר נמוך לפחות ב-35% מהחציון של 8 רשתות ומעלה. החציון הוא המחיר שבאמצע: חצי מהרשתות זולות ממנו וחצי יקרות ממנו.</li><li>המחיר נמוך גם מהממוצע של אותה רשת ב-30 הימים האחרונים.</li><li>ברשת של 30 סניפים ומעלה המחיר תקף ברבע מהסניפים לפחות, ולא בפחות מ-15. ברשת קטנה יותר הוא תקף ב-35% מהסניפים לפחות.</li><li>מבצעי מועדון, קופונים ומבצעים שתלויים בסכום קנייה לא נכללים, וגם לא אלכוהול, טבק ותחליפי חלב לתינוקות.</li></ul></section>
<section><h2>חשוב לדעת</h2><p>המידע מגיע מהקבצים שהרשתות מפרסמות לפי כללי שקיפות המחירים. ייתכנו טעויות, שינויים במהלך היום ומלאי שנגמר. לכן המחיר הקובע הוא תמיד המחיר בסניף ובקופה. "סניפי הרשת שנבדקו" הם הסניפים שמופיעים בקבצים שבידינו. האתר אינו קשור לרשתות או למותגים, והופעה ברשימה אינה המלצה.</p><p>${anyPaid ? 'חלק מהקישורים ל-KSP ול-iHerb הם קישורי שותפים, ונקבל עמלה אם תקנו דרכם. ' : ''}הקישורים ל-KSP ול-iHerb פותחים חיפוש באתרים שלהם. לא בדקנו שם את המחיר.</p></section>`;
    return `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><meta name="description" content="${esc(desc)}">${index ? `<link rel="canonical" href="${url}">` : '<meta name="robots" content="noindex">'}
<meta property="og:type" content="website"><meta property="og:locale" content="he_IL"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}"><meta name="twitter:card" content="summary">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'self'; script-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'"><link rel="icon" href="${up}favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="${up}${css}">${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>` : ''}</head>
<body data-date="${data.dataDate}"><a class="skip" href="#main">דילוג לתוכן</a><header><div class="wrap"><a class="brand" href="${up}">צניחות מחיר בסופר</a></div></header>
<nav aria-label="קטגוריות"><div class="wrap"><ul>${tabs.map(([s, n]) => `<li><a href="${up}${s ? `${s}/` : ''}"${index && s === slug ? ' aria-current="page"' : ''}>${n}</a></li>`).join('')}</ul></div></nav><main id="main">${main}</main>
<footer><div class="wrap"><p>פרויקט של <a href="https://pricewiseil.com">PriceWise</a>. מצאתם טעות? <a href="${REPO}/issues">כתבו לנו ב-GitHub</a>. האתר לא אוסף פרטים ולא משתמש בעוגיות.</p><p><a href="https://pricewiseil.com/b2b">לבעלי מותגים: נתוני מחיר על המוצרים שלכם</a></p></div></footer>${index ? `<script src="${up}${js}" defer></script>` : ''}</body></html>`;
  };
  const pages = [
    { slug: '', title: 'צניחות מחיר בסופר היום: מה באמת זול', desc: 'מוצרים שנמכרים היום ברשת אחת ב-35% ומעלה מתחת למחיר המקובל ברשתות השיווק, עם מספר הסניפים ותוקף המבצע. מתעדכן כל בוקר.', h1: 'צניחות המחיר בסופר היום', intro: 'מוצרים שמחירם היום נמוך בהרבה מהמקובל ברשתות, ונמוך גם מהממוצע החודשי באותה רשת. בלי מבצעי מועדון ובלי קופונים.', list: deals, groups: Object.entries(CATEGORIES).map(([s, c]) => [c.name, deals.filter((d) => d.category === s)]) },
    { ...TOP, list: deals.filter((d) => d.dropPct >= 50) },
    ...Object.entries(CATEGORIES).filter(([, c]) => c.title).map(([slug, c]) => ({ slug, ...c, list: deals.filter((d) => d.category === slug) })),
  ];
  for (const p of pages) write(p.slug ? `${p.slug}/index.html` : 'index.html', page(p));
  write('404.html', page({ slug: '404', index: false, title: 'העמוד לא נמצא', desc: 'העמוד לא נמצא', h1: 'העמוד לא נמצא', intro: '<a href="/israel-supermarket-drops/">לכל צניחות המחיר של היום</a>', list: [] }));
  write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map((p) => `<url><loc>${SITE}/${p.slug ? `${p.slug}/` : ''}</loc><lastmod>${data.checkedAt.slice(0, 10)}</lastmod></url>`).join('\n')}\n</urlset>\n`);
  write('version.json', JSON.stringify({ dataDate: data.dataDate, checkedAt: data.checkedAt, deals: deals.length })); write(`${key}.txt`, key); write('.nojekyll', ''); write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
  write('favicon.svg', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#0d5c3f"/><path d="M7 9l7 7 4-4 7 8m0-6v6h-6" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>');
  return { pages, deals };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const r = build({ data: JSON.parse(read('data/drops.json')), affiliates: JSON.parse(read('affiliates.json')) }); console.log(r.pages.map((p) => `${p.slug || 'home'}: ${p.list.length}`).join(', '));
}
