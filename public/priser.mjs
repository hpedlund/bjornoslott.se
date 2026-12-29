// Reads the price list (columns: Vad, Pris, Minimiavgift) from the Google Sheet
// and writes the prices into the page. If the list can't be read, visitors are
// asked to get in touch instead. No prices are stored on the site.
const amount = (text = '') => {
  const t = text.replace(/[\s\u00a0\u202f]|kr/gi, '');
  return /^\d{1,7}$/.test(t) && +t > 0 ? +t : null;
};
const cells = (line) => [...line.matchAll(/(?:^|[,;\t])(?:"((?:[^"]|"")*)"|([^,;\t]*))/g)]
  .map((m) => (m[1] ?? m[2] ?? '').replace(/""/g, '"').trim());

function parsePrices(csv) {
  const prices = new Map();
  for (const line of csv.replace(/^\uFEFF/, '').split(/\r?\n/)) {
    const [name = '', price, min] = cells(line);
    if (name && amount(price)) prices.set(name.toLowerCase(), { price: amount(price), min: amount(min) });
  }
  return prices;
}

const kr = (n) => `${String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0')}\u00a0kr`;

// The first season to show. A season counts as over from October
const nextSeason = (now = new Date()) => now.getFullYear() + (now.getMonth() >= 9 ? 1 : 0);

// Seasons in order, without the ones that have passed
const seasons = (prices, year = nextSeason()) => [...prices]
  .filter(([name, p]) => /^\d{4}$/.test(name) && +name >= year && p.min)
  .sort(([a], [b]) => a - b)
  .map(([name, p]) => [name, kr(p.price), kr(p.min)]);

function row(season) {
  const tr = document.createElement('tr');
  season.forEach((text, i) => {
    const td = document.createElement('td');
    td.textContent = text;
    if (i) td.className = 'num';
    tr.append(td);
  });
  return tr;
}

// Fills in the prices inside box. False if one is missing, so that no text has a gap in it
function fill(box, prices) {
  let complete = true;
  for (const el of box.querySelectorAll('[data-pris]')) {
    const value = prices.get(el.dataset.pris)?.[el.dataset.varde];
    if (value) el.textContent = kr(value);
    else complete = false;
  }
  const body = box.querySelector('#priser tbody');
  if (body) {
    const rows = seasons(prices).map(row);
    body.replaceChildren(...rows);
    if (!rows.length) complete = false;
  }
  return complete;
}

// The lines of the bill as [text, amount]. An amount is null when the list has no price for it
export function bill(prices, { year, guests, heaters, lusthuset }) {
  const season = prices.get(year);
  const people = season.price * guests;
  const lines = [people < season.min
    ? [`Minimiavgift ${year}`, season.min]
    : [`${guests} ${guests === 1 ? 'gäst' : 'gäster'} × ${kr(season.price)}`, people]];
  lines.push(['Bokningsavgift', prices.get('bokningsavgift').price]);
  const heater = prices.get('gasolvärmare');
  if (heaters && heater) lines.push([`${heaters} gasolvärmare × ${kr(heater.price)}`, heater.price * heaters]);
  if (lusthuset) lines.push(['Bröllopsnatt i Lusthuset', prices.get('lusthuset')?.price ?? null]);
  return { lines, total: lines.reduce((sum, [, n]) => sum + n, 0) };
}

function calculator(form, prices) {
  const years = seasons(prices).map(([year]) => year);
  if (!years.length || !prices.has('bokningsavgift')) return;
  const { year, guests, heaters, lusthuset } = form.elements;
  year.replaceChildren(...years.map((y) => new Option(y, y)));
  form.querySelector('[data-tillval]').hidden = !prices.has('gasolvärmare');
  const [body, total, note] = ['tbody', 'tfoot td', '.note'].map((s) => form.querySelector(s));
  const update = () => {
    const bad = !guests.checkValidity() ? 'Skriv antalet gäster, från 1 till 350.'
      : !heaters.checkValidity() ? 'Skriv antalet gasolvärmare, från 0 till 50.' : '';
    form.querySelector('table').hidden = !!bad;
    note.textContent = bad;
    if (bad) return;
    const n = +guests.value;
    const sum = bill(prices, { year: year.value, guests: n, heaters: +heaters.value, lusthuset: lusthuset.checked });
    body.replaceChildren(...sum.lines.map(([text, price]) => row([text, price === null ? 'fråga oss' : kr(price)])));
    total.textContent = kr(sum.total);
    note.textContent = [
      sum.lines[0][0].startsWith('Minimi') && 'Med så få gäster gäller minimiavgiften.',
      n > 180 && 'Omkring 180 gäster kan sitta till bords samtidigt.',
      n > 160 && 'Vi har stolar för 160 gäster. Resten ordnar ni själva.',
      sum.lines.some(([, price]) => price === null) && 'Priset för Lusthuset är inte med i summan.',
      'Mat, dryck och musik ordnar ni själva och ingår inte.',
    ].filter(Boolean).join(' ');
  };
  form.addEventListener('input', update);
  form.addEventListener('submit', (e) => e.preventDefault());
  update();
  form.hidden = false;
}

function show(prices) {
  const form = document.getElementById('raknare');
  if (form) calculator(form, prices);
  for (const block of document.querySelectorAll('[data-priser-block]')) {
    const status = block.previousElementSibling;
    const ok = fill(block, prices);
    block.hidden = !ok;
    status.hidden = ok;
    status.innerHTML = 'Priserna kunde inte laddas. <a href="/kontakt/">Kontakta oss</a> så berättar vi vad det kostar, eller ring Sofia på <a href="tel:+46703312003">070-331 20 03</a>.';
  }
  for (const fact of document.querySelectorAll('[data-priser-fakta]')) {
    if (fill(fact, prices)) continue;
    const link = document.createElement('a');
    link.href = '/kontakt/';
    const english = document.documentElement.lang === 'en';
    link.textContent = english ? 'Contact us' : 'Kontakta oss';
    fact.querySelector('dd').replaceChildren(link);
    fact.querySelector('dt').textContent = english ? 'the price could not be loaded' : 'priset kunde inte laddas';
  }
}

for (const block of document.querySelectorAll('[data-priser-block]')) {
  block.previousElementSibling.textContent = 'Hämtar priserna …';
}
for (const el of document.querySelectorAll('[data-priser-fakta] [data-pris]')) el.textContent = '…';

fetch(document.querySelector('script[data-priser]').dataset.priser, { signal: AbortSignal.timeout(10000) })
  .then((r) => (r.ok ? r.text() : Promise.reject(new Error(`HTTP ${r.status}`))))
  .then(parsePrices)
  .catch((e) => {
    console.warn('Prislistan kunde inte hämtas:', e);
    return new Map();
  })
  .then(show);
