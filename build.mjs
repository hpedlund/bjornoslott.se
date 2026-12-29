// Builds the site into dist/. No packages needed: node build.mjs
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { layout } from './src/layout.mjs';
import { floorPlan } from './src/plans.mjs';

const root = dirname(fileURLToPath(import.meta.url));
const at = (...p) => join(root, ...p);
const json = (p) => JSON.parse(readFileSync(at(p), 'utf8'));
const config = json('src/config.json');
const photos = json('src/images.json');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

// <photo name="slottet" alt="..." sizes="50vw"> becomes a responsive <img>
export function photo({ name, alt, sizes = '(max-width: 700px) 100vw, 50vw', eager }) {
  const p = photos[name];
  if (!p) throw new Error(`Unknown photo: ${name}`);
  if (alt === undefined) throw new Error(`Photo ${name} has no alt text`);
  const src = (w) => `/img/${name}-${w}.webp`;
  const fallback = p.widths.find((w) => w >= 900) ?? p.widths.at(-1);
  return `<img src="${src(fallback)}" srcset="${p.widths.map((w) => `${src(w)} ${w}w`).join(', ')}" sizes="${sizes}" width="${p.width}" height="${p.height}" alt="${alt}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async">`;
}

const attrs = (s) => Object.fromEntries([...s.matchAll(/(\w+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));

// Prices are never stored here: the browser reads them from the Google Sheet.
// <price of="2027"> or <price of="2027" get="min"> is an amount, <price-table> the seasons.
// Text with prices goes inside <prices>...</prices>, which is shown once they are read.
const price = ({ of, get = 'price', text = '' }) => `<span data-pris="${of.toLowerCase()}" data-varde="${get}">${text}</span>`;
const pricesBlock = (inner) => `<p class="notice" role="status">Vill du veta vad det kostar? <a href="/kontakt/">Kontakta oss</a> eller ring Sofia på <a href="tel:+46703312003">070-331 20 03</a>.</p><div class="flow" data-priser-block hidden>${inner}</div>`;
const priceTable = `<table id="priser">
    <thead><tr><th>Säsong</th><th class="num">Per person</th><th class="num">Minimiavgift</th></tr></thead>
    <tbody></tbody>
  </table>`;

// Adds up a wedding. Stays hidden until the prices have been read
const calculator = `<form class="calculator" id="raknare" hidden>
    <h2>Räkna ut ert pris</h2>
    <div class="fields">
      <label>Säsong <select name="year"></select></label>
      <label>Antal gäster <input name="guests" type="number" inputmode="numeric" min="1" max="350" step="1" value="100" required></label>
      <label data-tillval="gasolvärmare">Gasolvärmare, antal <input name="heaters" type="number" inputmode="numeric" min="0" max="50" step="1" value="0" required></label>
      <label class="check"><input name="lusthuset" type="checkbox"> Bröllopsnatt i Lusthuset</label>
    </div>
    <div aria-live="polite">
      <table><tbody></tbody><tfoot><tr><th scope="row">Totalt</th><td class="num"></td></tr></tfoot></table>
      <p class="note"></p>
    </div>
  </form>`;

const contactForm = config.tallyFormId
  ? `<iframe class="form" id="tally" src="https://tally.so/embed/${config.tallyFormId}?dynamicHeight=1&amp;alignLeft=1&amp;hideTitle=1&amp;transparentBackground=1" title="Kontaktformulär"></iframe>
     <p><a href="https://tally.so/r/${config.tallyFormId}">Syns inte formuläret? Öppna det i ett eget fönster.</a></p>`
  : `<div class="placeholder"><p><strong>Här kommer kontaktformuläret.</strong></p><p>Det kopplas in före lansering. Ring oss så länge.</p></div>`;

// The way on from every wedding page
const wedding = `<section class="band pale flow">
  <h2>Vill ni fira hos oss?</h2>
  <p>Se vilka datum som är lediga, eller kom och titta på logen och parken först.</p>
  <p class="actions"><a class="button" href="/fest-brollop/bokningar/">Se lediga datum</a><a class="button second" href="/kontakt/?arende=visning">Boka visning</a></p>
</section>`;

function files(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)]);
}

rmSync(at('dist'), { recursive: true, force: true });
cpSync(at('public'), at('dist'), { recursive: true });

const urls = [];
const pages = [];
for (const file of files(at('src/pages')).sort()) {
  const source = readFileSync(file, 'utf8');
  const head = source.match(/^<!--(\{[\s\S]*?\})-->/);
  if (!head) throw new Error(`${file} has no settings at the top`);
  const page = JSON.parse(head[1]);
  const slug = relative(at('src/pages'), file).replace(/\\/g, '/').replace(/(^|\/)index\.html$/, '').replace(/\.html$/, '');
  page.path = slug === '404' ? '/404.html' : slug ? `/${slug}/` : '/';
  const body = source.slice(head[0].length)
    .replace(/<photo\s([^>]*)>/g, (_, a) => {
      const img = photo(attrs(a));
      return page.enlarge ? `<a href="/img/${attrs(a).name}-${photos[attrs(a).name].widths.at(-1)}.webp">${img}</a>` : img;
    })
    .replace(/<price\s([^>]*)>/g, (_, a) => price(attrs(a)))
    .replace('<price-table>', priceTable)
    .replace('<price-calculator>', calculator)
    .replace(/<floor-plan name="(\w+)">/g, (_, name) => floorPlan(name))
    .replace(/<prices>([\s\S]*?)<\/prices>/g, (_, inner) => pricesBlock(inner))
    .replace('<wedding-next>', wedding)
    .replace('<contact-form>', contactForm)
    .replace('<wedding-dates>', `<div id="dates" data-src="${esc(config.datesUrl)}"><p class="notice">Listan visas inte just nu. <a href="/kontakt/">Kontakta oss för lediga datum</a>, eller ring Sofia på <a href="tel:+46703312003">070-331 20 03</a>.</p></div>`);
  page.pricesUrl = /data-pris=|id="priser"/.test(body) && config.pricesUrl;
  page.form = source.includes('<contact-form>');
  const out = slug === '404' ? at('dist/404.html') : at('dist', slug, 'index.html');
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, layout({ page, body, config, photo, esc }));
  if (slug === '404') continue;
  urls.push(config.url + page.path);
  pages.push(`- [${page.title}](${config.url}${page.path}): ${page.description}`);
}

// GitHub Pages can't redirect, so each old WordPress address gets a page that sends visitors on
for (const [from, to] of Object.entries(json('src/redirects.json'))) {
  if (urls.includes(config.url + from)) throw new Error(`${from} is a page and can't be redirected`);
  if (!urls.includes(config.url + to)) throw new Error(`Redirect to a missing page: ${to}`);
  mkdirSync(at('dist', from), { recursive: true });
  writeFileSync(at('dist', from, 'index.html'), `<!doctype html>
<html lang="sv">
<head>
<meta charset="utf-8">
<title>Sidan har flyttat – Björnö Slott</title>
<meta http-equiv="refresh" content="0; url=${to}">
<link rel="canonical" href="${config.url}${to}">
</head>
<body><p>Sidan har flyttat. <a href="${to}">Gå till den nya sidan</a></p></body>
</html>
`);
}
const oldFiles = at('dist/wp-content/uploads/2025/04');
mkdirSync(oldFiles, { recursive: true });
cpSync(at('public/files/Teknik_brollop_katalog_2.pdf'), join(oldFiles, 'Teknik_brollop_katalog_2.pdf'));

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${u}</loc></url>`).join('\n')}
</urlset>
`;
// A plain summary for AI services, made from the pages' own titles and descriptions
writeFileSync(at('dist/llms.txt'), `# Björnö Slott

> Bröllopslokal för upp till 350 gäster, helinackordering för hästar och lägenheter vid vattnet strax norr om Kalmar.

Adress: Björnö Säteri 101, 395 98 Läckeby. Telefon: 070-331 20 03 (Sofia Edlund), 070-331 20 04 (Dan Edlund).

## Sidor

${pages.join('\n')}
`);
// The two last names are the ones WordPress used
for (const name of ['sitemap', 'sitemap_index', 'page-sitemap']) writeFileSync(at('dist', `${name}.xml`), sitemap);
// Links start at the top level. On GitHub's own address the site is in a folder,
// so the folder's name (BASE_PATH, for example /bjornoslott.se) goes in front of them.
const base = (process.env.BASE_PATH || '').replace(/\/$/, '');
if (base) {
  for (const file of files(at('dist')).filter((f) => /\.(html|css|m?js)$/.test(f))) {
    const text = readFileSync(file, 'utf8');
    writeFileSync(file, file.endsWith('.html')
      ? text.replace(/((?:href|src|srcset)="|url=)\/(?!\/)/g, `$1${base}/`).replace(/(srcset="[^"]*")/g, (s) => s.replace(/, \//g, `, ${base}/`))
      : text.replace(/(url\(|["'`])\/(?=[a-z-]+\/)/g, `$1${base}/`));
  }
}
console.log(`Built ${urls.length} pages into dist/${config.live ? '' : ', hidden from search engines'}`);
