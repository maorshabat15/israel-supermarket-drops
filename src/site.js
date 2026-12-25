// The page is complete without this file. It marks deals that ended after the page was built and says when the data is old.
const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jerusalem', dateStyle: 'short' }).format(new Date());
for (const card of document.querySelectorAll('[data-ends]')) {
  if (card.dataset.ends && card.dataset.ends < today) { card.classList.add('ended'); card.querySelector('.ended-note').hidden = false; }
}
if ((Date.parse(today) - Date.parse(document.body.dataset.date)) / 86400000 >= 2) document.getElementById('stale').hidden = false;
const id = location.hash.slice(1);
if (/^p-\d+$/.test(id) && !document.getElementById(id)) document.getElementById('gone').hidden = false;
// On a phone the category bar scrolls sideways: bring the current category into view.
const tab = document.querySelector('nav [aria-current]'); const bar = tab?.closest('ul');
if (bar) { const t = tab.getBoundingClientRect(); const b = bar.getBoundingClientRect(); bar.scrollLeft += t.left - b.left - (b.width - t.width) / 2; }
