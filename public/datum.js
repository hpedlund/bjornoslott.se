// Shows the wedding dates from the Google Sheet (columns: Datum, Status).
// If anything goes wrong, the "contact us" message already on the page stays.
{
  const MONTHS = ['januari', 'februari', 'mars', 'april', 'maj', 'juni', 'juli', 'augusti', 'september', 'oktober', 'november', 'december'];
  const DAYS = ['söndag', 'måndag', 'tisdag', 'onsdag', 'torsdag', 'fredag', 'lördag'];
  const LABELS = { ledig: 'Ledig', preliminar: 'Preliminärt bokad', bokad: 'Bokad', okand: 'Fråga oss' };
  // If a date is listed twice, the more cautious status wins
  const CAUTION = ['ledig', 'okand', 'preliminar', 'bokad'];

  function parseDate(text) {
    const t = text.trim().toLowerCase();
    let m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    let parts = m && [+m[1], +m[2] - 1, +m[3]];
    if (!parts && (m = t.match(/^(\d{1,2})\s+([a-zåäö]{3,})\.?\s+(\d{4})$/))) {
      parts = [+m[3], MONTHS.findIndex((x) => x.startsWith(m[2])), +m[1]];
    }
    if (!parts) return null;
    const d = new Date(...parts);
    return d.getMonth() === parts[1] && d.getDate() === parts[2] ? d : null;
  }

  function parseStatus(text) {
    const t = text.trim().toLowerCase();
    if (/prel/.test(t)) return 'preliminar';
    if (/^(bok|upptag|grattis)/.test(t)) return 'bokad';
    return t === 'ledig' || t === 'ledigt' ? 'ledig' : 'okand';
  }

  function parseSheet(csv) {
    const found = new Map();
    csv.replace(/^\uFEFF/, '').split(/\r?\n/).forEach((line, i) => {
      const [date = '', status = ''] = line.split(/[,;\t]/).map((c) => c.replace(/^"|"$/g, ''));
      if (!date.trim()) return;
      const day = parseDate(date);
      if (!day) {
        if (i) console.warn(`Rad ${i + 1} i datumlistan kunde inte läsas: ${line}`);
        return;
      }
      const value = parseStatus(status);
      const before = found.get(+day);
      if (!before || CAUTION.indexOf(value) > CAUTION.indexOf(before.status)) found.set(+day, { day, status: value });
    });
    return [...found.values()].sort((a, b) => a.day - b.day);
  }

  const el = (tag, className, ...children) => {
    const e = document.createElement(tag);
    if (className) e.className = className;
    e.append(...children);
    return e;
  };
  const shift = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const short = (d) => `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`;
  const iso = (d) => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');

  function tile({ day, status }) {
    // The hall is always let from Thursday to Monday, whichever of those days the party is on
    const since = (day.getDay() + 3) % 7;
    const thursday = shift(day, -since);
    const period = `tors ${short(thursday)} – mån ${short(shift(thursday, 4))}`;
    const access = since > 4 ? DAYS[day.getDay()] : since === 2 ? period : `${DAYS[day.getDay()]}, ${period}`;
    const box = el(status === 'bokad' ? 'div' : 'a', '',
      el('strong', '', `${day.getDate()} ${MONTHS[day.getMonth()]}`), el('small', '', access),
      el('b', '', status === 'ledig' ? 'Ledig, fråga oss' : LABELS[status]));
    if (status !== 'bokad') box.href = `/kontakt/?datum=${iso(day)}`;
    return el('li', status, box);
  }

  function show(root, rows) {
    const years = Map.groupBy ? Map.groupBy(rows, (r) => r.day.getFullYear())
      : rows.reduce((m, r) => m.set(r.day.getFullYear(), [...(m.get(r.day.getFullYear()) || []), r]), new Map());
    const parts = [...years].map(([year, list]) => {
      const free = list.filter((r) => r.status === 'ledig').length;
      const ask = el('a', '', 'Fråga oss om lediga datum');
      ask.href = '/kontakt/?arende=fest';
      const text = free ? `${free} ${free === 1 ? 'ledigt' : 'lediga'} datum` : ask;
      const section = el('section', 'year', el('header', '', el('h2', '', String(year)), el('p', '', text)), el('ul', 'dates', ...list.map(tile)));
      return section;
    });
    root.replaceChildren(...parts);
  }

  const root = document.getElementById('dates');
  if (root) {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), 10000);
    fetch(root.dataset.src, { signal: stop.signal })
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((csv) => {
        const rows = parseSheet(csv).filter((r) => r.day >= today);
        if (rows.length) show(root, rows);
      })
      .catch((e) => console.warn('Datumlistan kunde inte hämtas:', e))
      .finally(() => clearTimeout(timer));
  }
}
