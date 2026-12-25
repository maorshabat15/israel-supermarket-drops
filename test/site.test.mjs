import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { build, SITE } from '../scripts/build.mjs';
import { active, allowed, categoryOf, shopLinks, tidy, validate } from '../src/deals.mjs';

const affiliates = JSON.parse(fs.readFileSync('affiliates.json', 'utf8')); const real = JSON.parse(fs.readFileSync('data/drops.json', 'utf8'));
const deal = (o = {}) => ({ barcode: '7290000000001', name: 'משחת שיניים <b> 75 מ"ל', chain: 'רשת א', price: 10, marketMedian: 20, chains: 12, dropPct: 50, avg30: 18, kind: 'promo', promoEnds: '2026-12-31', minQty: 2, payTotal: 20, maxQty: 3, branches: 22, chainBranches: 47, file: { date: '2026-12-24', time: '00:40' }, ...o });
const data = (drops) => ({ dataDate: '2026-12-24', checkedAt: '2026-12-25T07:26:00.000Z', drops });
const three = () => data([deal(), deal({ barcode: '7290000000002', name: 'תה ירוק 20 שקיקים', dropPct: 40, price: 12, minQty: 1, payTotal: 12, promoEnds: null, kind: 'shelf', file: null }), deal({ barcode: '7290000000003', name: "פיניש ג'ל למדיח 1 ליטר", promoEnds: '2026-12-24' })]);
const out = (d, today = '2026-12-25') => { const dist = fs.mkdtempSync(path.join(os.tmpdir(), 'drops-')); build({ data: d, affiliates, today, dist }); return (f) => fs.readFileSync(path.join(dist, f), 'utf8'); };
const graph = (h) => JSON.parse(/ld\+json">(.*?)<\/script>/s.exec(h)[1])['@graph'];

test('the committed data is valid and builds all pages', () => {
  validate(real); const read = out(real, real.dataDate);
  for (const p of ['', 'pharm-hygiene/', 'cleaning-home/', 'pantry-coffee/', 'top-50-percent-drops/']) {
    const h = read(`${p}index.html`); assert.match(h, /<html lang="he" dir="rtl">/); assert.equal(h.match(/<h1/g).length, 1); assert.ok(h.includes(`<link rel="canonical" href="${SITE}/${p}">`));
    assert.doesNotMatch(h.replace(/<script.*?<\/script>/gs, ''), /undefined|NaN|null/); assert.ok(h.includes('href="https://pricewiseil.com">השוו את כל הסל באזורכם ב-PriceWise')); assert.ok(h.includes('https://pricewiseil.com/b2b'));
    const cards = h.match(/<li class="deal"/g)?.length ?? 0; for (const s of ['שתף דיל בוואטסאפ', 'סניפי הרשת שנבדקו</p>', 'המחיר הקובע הוא המחיר בסניף ובקופה.</p>']) assert.equal(h.split(s).length - 1, cards, s);
    const [ld] = graph(h); assert.equal(ld['@type'], 'ItemList'); assert.equal(ld.itemListElement.length, cards); for (const x of ld.itemListElement) { assert.equal(x.item.offers.priceCurrency, 'ILS'); assert.ok(Number(x.item.offers.price) > 0); assert.match(x.item.gtin13, /^\d{13}$/); }
    const d = /name="description" content="(.*?)"/.exec(h)[1]; assert.ok(d.length >= 70 && d.length <= 160, `${p} ${d.length}`);
  }
  assert.equal(read('sitemap.xml').match(/<loc>/g).length, 5);
});
test('a card: honest price, quantity, reach, file time, escaped text and a share link', () => {
  const h = out(three())('pharm-hygiene/index.html').replaceAll('\u00a0', ' ');
  for (const s of ['10.00 ₪', '50% מתחת לחציון', 'מחיר ליחידה', 'בקניית 2 יחידות ב-20.00 ₪', 'עד 3 ללקוח', 'המבצע עד 31.12.2026', 'תקף ב-22 מתוך 47 סניפי הרשת שנבדקו', '24.12.2026, 00:40', '&lt;b&gt;']) assert.ok(h.includes(s), s);
  const share = decodeURIComponent(/wa\.me\/\?text=([^"]+)"/.exec(h)[1]); assert.ok(share.includes(`${SITE}/pharm-hygiene/#p-7290000000001`)); assert.ok(share.includes('22 מתוך 47'));
  const { offers } = graph(h)[0].itemListElement[0].item; assert.equal(offers.price, '20.00'); assert.equal(offers.eligibleQuantity.minValue, 2); assert.equal(offers.priceValidUntil, '2026-12-31');
});
test('ended promotions disappear and an empty category says so', () => {
  assert.equal(active(three(), '2026-12-25').length, 2); assert.equal(active(three(), '2026-12-24').length, 3);
  assert.match(out(three())('cleaning-home/index.html'), /היום אין בקטגוריה הזאת מוצרים/);
});
test('categories, excluded products and names', () => {
  const c = {
    'pharm-hygiene': ['גליס מסכת לחות לשיער 400 מ"ל', "חיתולי פמפרס פרימיום VP מידה 7 20 יח'", 'או בה - קלאסי טמפונים'],
    'cleaning-home': ["פיניש קוואנטום קפסולות ג'ל", 'כביסכל מנקה מבשם רצפות מרוכז', 'אבקה עוצמתית להסרת כתמים קשים', 'סוללות פלוס פאוור D', 'צלחות גדול 100 יח'],
    'pantry-coffee': ['תה ליפטון ירוק', "צ'וקטה דואו ממרח חלב וממרח אגוזי לוז", 'חומוס לבן גדול יבש', 'טחינה אל ארז', 'שעועית ארגנטינאית', 'קרוטונים מתובלים למרק', 'מרסי - בונבוניירת שוקולד'],
    'fresh-frozen': ['גלידת שמנת וניל', 'שניצל עוף דק', 'בצק עלים מוקפא', 'גבינת חלומי חלב בקר 28%', 'מאגדת גלידת שמנת וניל בשוקולד דובאי', 'אוכמניות טריות'],
  };
  for (const [k, names] of Object.entries(c)) for (const n of names) assert.equal(categoryOf(n), k, n);
  for (const n of ['סי. גראס גוורצטרמינר חצי מתוק 750 מ"ל', 'בירה גולדסטאר', 'יין אדום יבש', 'מטרנה מהדרין', 'טבק לגלגול']) assert.equal(allowed(n), false, n);
  for (const n of ['חומץ בן יין אדום', 'משחת שיניים', 'יינות ביתן מגבונים']) assert.equal(allowed(n), true, n);
  assert.equal(tidy('גלידה 275גרם(9)'), 'גלידה 275גרם'); assert.equal(tidy('טחינה 1 ק"ג אין חזרות!'), 'טחינה 1 ק"ג');
});
test('shop links: only relevant products, no price claim, affiliate only when set', () => {
  const [ksp, iherb] = shopLinks('סנסודיין משחת שיניים רגישות 75 מ"ל', affiliates); assert.equal(new URL(ksp.url).searchParams.get('search'), 'סנסודיין משחת שיניים רגישות'); assert.equal(new URL(iherb.url).searchParams.get('kw'), 'toothpaste'); assert.equal(iherb.paid, Boolean(affiliates.iherb.affiliate));
  assert.deepEqual(shopLinks('תה ירוק', affiliates), []);
  const paid = { ...affiliates, iherb: { ...affiliates.iherb, affiliate: 'rcode=ABC123' }, ksp: { ...affiliates.ksp, enabled: false } }; const l = shopLinks('שמפו', paid); assert.equal(l.length, 1); assert.ok(l[0].paid && l[0].url.includes('rcode=ABC123'));
});
test('bad data stops the build', () => {
  for (const o of [{ price: 0 }, { price: 25 }, { avg30: 9 }, { dropPct: 80 }, { dropPct: 41 }, { branches: 48 }, { branches: null }, { barcode: '12' }, { chains: 3 }, { promoEnds: 'soon' }, { name: '' }]) { const d = three(); d.drops[0] = deal(o); assert.throws(() => validate(d), undefined, JSON.stringify(o)); }
  assert.throws(() => validate(data([]))); assert.throws(() => validate({ ...three(), dataDate: 'x' }));
});
