// Turns the daily data file into the deals each page shows. Pure functions.
export const CATEGORIES = {
  'pharm-hygiene': { name: 'פארם והיגיינה', title: 'מבצעי פארם והיגיינה בסופר היום', h1: 'צניחות מחיר בפארם ובהיגיינה', desc: 'משחות שיניים, חיתולים, טיפוח ומוצרי היגיינה במחיר נמוך בהרבה מהמקובל ברשתות השיווק. מתעדכן כל בוקר מקובצי שקיפות המחירים.', intro: 'משחות שיניים, חיתולים, טיפוח והיגיינה נשית. המוצרים האלה נשמרים היטב, כך ששווה לקנות אותם כשהמחיר יורד.' },
  'cleaning-home': { name: 'ניקיון ובית', title: 'מבצעי ניקיון ומוצרים לבית היום', h1: 'צניחות מחיר בניקיון ובמוצרים לבית', desc: 'טבליות למדיח, כביסה, ניקוי רצפות, חד-פעמי וסוללות במחיר נמוך בהרבה מהמקובל ברשתות השיווק. מתעדכן כל בוקר.', intro: 'מדיח, כביסה, רצפות, חד-פעמי וסוללות. לפני שקונים כמות, בדקו כמה יחידות יש באריזה וכמה מותר לקנות במבצע.' },
  'pantry-coffee': { name: 'מזווה, קפה ותה', title: 'מבצעי מזווה, קפה ותה בסופר היום', h1: 'צניחות מחיר במזווה, בקפה ובתה', desc: 'קפה, תה, שימורים, קטניות, רטבים וממרחים במחיר נמוך בהרבה מהמקובל ברשתות השיווק. מתעדכן כל בוקר.', intro: 'קפה, תה, קטניות, שימורים, רטבים, ממרחים וחטיפים. מוצרים יבשים שאפשר לקנות מראש כשהמחיר טוב.' },
  'fresh-frozen': { name: 'קירור, הקפאה וטרי' }, // shown on the home page only
};
const RULES = [
  ['pharm-hygiene', /שיניים|חיתול|פמפרס|האגיס|מגבונ|טמפונ|תחבושות|קוטקס|אולוויז|שיער|שמפו|דאודורנט|דיאודורנט|רחצה|סבון|גילוח|רפידות הנקה|מי פה|תחתוני ספיגה|פלסטר|ויטמין|אומגה/],
  ['cleaning-home', /מדיח|פיניש|כביסה|מרכך|כתמים|מנקה|ניקוי|רצפות|אקונומיקה|אסלה|סנו(?![א-ת])|נוזל כלים|לכלים|שקיות אשפה|נייר טואלט|מגבות נייר|סוללות|צלחות|כוסות|חד פעמי|נייר אפייה|אלומיניום|מטליות|ספוג|נרות|קוטל/],
  ['fresh-frozen', /קפוא|מוקפא|גליד|ארטיק|סנפרוסט|שניצל|עוף|בשר|בקר|דג |סלמון|פיצה|בורקס|בצק|גבינ|יוגורט|חלב|חמאה|שמנת|מעדן|קוטג|ביצים|פטריות|עגבניות? שרי|אוכמניות|טרי(?![א-ת])|טריות|טריים|נקניק|פסטרמה/],
];
/** A spread that mentions milk is a pantry product, whatever the general rules say. */
const PANTRY = /ממרח|קפה|(?<![א-ת])תה(?![א-ת])|שוקולד|בונבוניירת|וופל|עוגיות|חטיף|קרוטונים|שימורי|רוטב|מרק|פסטה|טחינה|שמן|אורז|קמח|סוכר|קורנפלקס|דגני/;
const NOT_PANTRY = /גליד|קפוא|מוקפא|בצק|פיצה|שיער|שיניים|מדיח|שמנת|מעדן|רחצה|סבון/;
export function categoryOf(name) {
  if (PANTRY.test(name) && !NOT_PANTRY.test(name)) return 'pantry-coffee';
  return RULES.find(([, re]) => re.test(name))?.[0] ?? 'pantry-coffee';
}
/** Not advertised here: alcohol, tobacco and infant formula. */
const EXCLUDED = /(?<![א-ת])(?:יין|בירה|וודקה|ויסקי|וויסקי|ליקר|ערק|ג'ין|רום|טקילה|קברנה|מרלו|שרדונה|סוביניון|סירה|שיראז|ריזלינג|מוסקט|למברוסקו|קאווה|פרוסקו|שמפניה|ברנדי|קוניאק)(?![א-ת])|גוורצטרמינר|חצי מתוק|חצי יבש|אלכוהול|סיגרי|טבק|טאבק|iqos|heets|מטרנה|סימילאק|נוטרילון|תמ"ל|תרכובת מזון|פורמולה/i;
export const allowed = (name) => !EXCLUDED.test(name) || /חומץ/.test(name);
export const tidy = (name) => String(name).replace(/\(\d+\)\s*$/, '').replace(/אין חזרות!?/g, '').replace(/[=*]+/g, ' ').replace(/''/g, '"').replace(/\s+/g, ' ').trim();

export const todayIL = (at = new Date()) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jerusalem', dateStyle: 'short' }).format(at);

/** Throws on anything that is not a clean data file, so a broken morning never replaces a good page. */
export function validate(data) {
  const day = /^20\d\d-\d\d-\d\d$/; const fail = (why) => { throw new Error(`data/drops.json: ${why}`); };
  if (!day.test(data?.dataDate) || !Number.isFinite(Date.parse(data.checkedAt))) fail('dates');
  if (!Array.isArray(data.drops) || data.drops.length < 3) fail('fewer than 3 drops');
  const seen = new Set();
  for (const d of data.drops) {
    const id = `${d.barcode} ${d.name}`;
    if (!/^\d{12,13}$/.test(d.barcode) || seen.has(d.barcode)) fail(`barcode ${id}`); seen.add(d.barcode);
    if (typeof d.name !== 'string' || d.name.length < 3 || d.name.length > 160 || !d.chain) fail(`text ${id}`);
    if (!(d.price > 0 && d.price < d.marketMedian && d.price < d.avg30)) fail(`price ${id}`);
    if (!(d.dropPct >= 30 && d.dropPct < 75) || Math.abs((1 - d.price / d.marketMedian) * 100 - d.dropPct) > 1) fail(`drop ${id}`);
    if (!(Number.isInteger(d.branches) && d.branches > 0 && d.branches <= d.chainBranches)) fail(`branches ${id}`);
    if (!(d.chains >= 8) || !(d.minQty >= 1) || !(d.payTotal > 0)) fail(`offer ${id}`);
    if (d.promoEnds !== null && !day.test(d.promoEnds)) fail(`end ${id}`);
  }
  return data;
}
/** What may be shown today: still running, allowed, deepest first, with a clean name and a category. */
export const active = (data, today = todayIL()) => data.drops.filter((d) => (!d.promoEnds || d.promoEnds >= today) && allowed(d.name)).map((d) => ({ ...d, name: tidy(d.name), category: categoryOf(d.name) })).sort((a, b) => b.dropPct - a.dropPct);

const searchText = (name) => name.replace(/["'׳״`*()[\],+%-]/g, ' ').replace(/(?<!\S)\d+(?:[.,]\d+)?\s*(?:מ\s?ל|ליטר|גרם|גר|ג|ק\s?ג|יחידות|יח)?(?![א-תA-Za-z0-9])/g, ' ').replace(/\s+/g, ' ').trim().split(' ').slice(0, 5).join(' ');
/** Search links only. We hold no price from these shops, so nothing next to them may claim one. */
export function shopLinks(name, cfg) {
  const kind = cfg.kinds.find((k) => new RegExp(k.match, 'i').test(name)); if (!kind) return [];
  return kind.shops.filter((s) => cfg[s]?.enabled).map((s) => {
    const u = new URL(cfg[s].url); u.searchParams.set(cfg[s].query, s === 'iherb' ? kind.english : searchText(name));
    const tag = cfg[s].affiliate?.trim();
    if (tag) { const [k, v] = tag.split('='); if (!k || !v) throw new Error(`affiliates.json: ${s}.affiliate must look like name=value`); u.searchParams.set(k, v); }
    return { shop: s, label: cfg[s].label, url: u.toString(), paid: Boolean(tag) };
  });
}
