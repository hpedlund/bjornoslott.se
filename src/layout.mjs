const MENU = [
  ['/fest-brollop/', 'Bröllop'],
  ['/fest-brollop/bokningar/', 'Lediga datum'],
  ['/ridsport/', 'Stall'],
  ['/bo/', 'Boende'],
  ['/om-bjorno/', 'Om Björnö'],
  ['/kontakt/', 'Kontakt'],
];

const SECTIONS = {
  '/fest-brollop/': [
    ['/fest-brollop/', 'Översikt'],
    ['/fest-brollop/logen/', 'Logen'],
    ['/fest-brollop/parken/', 'Parken'],
    ['/fest-brollop/brollopsevenemang/', 'Priser'],
    ['/fest-brollop/bokningar/', 'Datum'],
    ['/hitta-hit/', 'Gäster'],
  ],
  '/ridsport/': [
    ['/ridsport/', 'Stall och ridsport'],
    ['/ridsport/inloggning-stall/', 'Logga in'],
  ],
  '/bo/': [
    ['/bo/', 'Översikt'],
    ['/bo/permanentboende/lagenheter/', 'Lägenheter'],
    ['/bo/semesterboende/oland/', 'Stugor på Öland'],
  ],
  '/om-bjorno/': [
    ['/om-bjorno/', 'Översikt'],
    ['/om-bjorno/historia/', 'Slottsspöket'],
    ['/om-bjorno/galleri/', 'Galleri'],
    ['/om-bjorno/fran-media/', 'Från media'],
  ],
};

// Pages that are reached from another page instead of from the section menu
const PARENTS = {
  '/fest-brollop/tips/': '/fest-brollop/',
  '/fest-brollop/bokningar/avbokningsregler/': '/fest-brollop/brollopsevenemang/',
};

// Marks the page you are on, or else the closest one above it in the menu
function menu(items, path, above) {
  const exact = items.some(([href]) => href === path);
  return items.map(([href, text]) => {
    const current = href === path ? 'page' : !exact && href === above ? 'true' : '';
    return `<li><a href="${href}"${current && ` aria-current="${current}"`}>${text}</a></li>`;
  }).join('');
}

function venue(config) {
  return {
    '@context': 'https://schema.org',
    '@type': ['EventVenue', 'LocalBusiness'],
    '@id': `${config.url}/#bjornoslott`,
    name: 'Björnö Slott',
    legalName: 'Björnö Slott AB',
    taxID: '556788-6360',
    url: `${config.url}/`,
    image: `${config.url}/img/dela.jpg`,
    logo: `${config.url}/img/logotyp.png`,
    description: 'Bröllopslokal för upp till 350 gäster, helinackordering för hästar och boende vid vattnet strax norr om Kalmar.',
    telephone: ['+46703312003', '+46703312004'],
    maximumAttendeeCapacity: 350,
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Björnö Säteri 101',
      postalCode: '395 98',
      addressLocality: 'Läckeby',
      addressCountry: 'SE',
    },
    sameAs: ['https://www.facebook.com/bjornoslott.se/'],
  };
}

export function layout({ page, body, config, photo, esc }) {
  const section = page.path === '/hitta-hit/' ? '/fest-brollop/' : Object.keys(SECTIONS).find((s) => page.path.startsWith(s));
  const english = page.lang === 'en';
  const swedish = english ? ' lang="sv"' : '';
  const url = config.url + page.path;
  const mainMenu = menu(MENU, page.path, section);
  const data = [venue(config)];
  if (page.faq) {
    // The questions on the page are the only source, so the two can't drift apart
    const qa = [...body.matchAll(/<summary>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/g)];
    data.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      // An answer with prices is left out, since the amounts only exist in the browser
      mainEntity: qa.filter(([, , a]) => !a.includes('data-pris')).map(([, q, a]) => ({
        '@type': 'Question',
        name: q.trim(),
        acceptedAnswer: { '@type': 'Answer', text: a.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim() },
      })),
    });
  }
  const sectionMenu = section
    ? `<nav class="section-menu" aria-label="I den här avdelningen"><ul>${menu(SECTIONS[section], page.path, PARENTS[page.path])}</ul></nav>`
    : '';
  const intro = page.home ? '' : `
<header class="intro${page.photo ? '' : ' plain'}${page.photoFocus ? ` ${page.photoFocus}` : ''}">
  <div class="intro-text"><h1>${page.h1}</h1>${page.lead ? `<p>${page.lead}</p>` : ''}</div>
  ${page.photo ? photo({ name: page.photo, alt: page.photoAlt, sizes: '100vw', eager: true }) : ''}
</header>`;

  const google = config.gtmId ? ' https://www.googletagmanager.com https://*.google-analytics.com' : '';
  const scripts = (page.form ? ' https://tally.so' : '') + (config.gtmId ? ' https://www.googletagmanager.com' : '');
  // Shown by statistik.js until the visitor has answered. Yes and no must look the same and be equally easy
  const consent = !config.gtmId ? '' : `
<section class="consent" id="samtycke" aria-label="${english ? 'Cookies' : 'Kakor'}" hidden>
  <p>${english
    ? 'May we use Google Analytics cookies to see how the website is used? You can change your answer at any time under “Cookie settings” at the bottom of the page. <a href="/privacy-policy/">Read more (in Swedish)</a>'
    : 'Får vi använda kakor från Google Analytics för att se hur webbplatsen används? Du kan ändra ditt svar när som helst under ”Kakinställningar” längst ner på sidan. <a href="/privacy-policy/">Läs mer</a>'}</p>
  <div class="actions"><button class="button" type="button" value="nej">${english ? 'No, decline' : 'Nej, neka'}</button><button class="button" type="button" value="ja">${english ? 'Yes, allow' : 'Ja, tillåt'}</button></div>
</section>`;

  return `<!doctype html>
<html lang="${page.lang || 'sv'}">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'self';${scripts && ` script-src 'self'${scripts};`} img-src 'self' data:${google}; connect-src 'self' https://docs.google.com${google}${google && ' https://*.google.com'}; frame-src https://tally.so; form-action https://cloud.hippocrates.se; base-uri 'none'">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(page.title)}</title>
<meta name="description" content="${esc(page.description)}">
${page.path === '/404.html' || !config.live ? '<meta name="robots" content="noindex">' : ''}
${page.path === '/404.html' ? '' : `<link rel="canonical" href="${url}">`}
<meta property="og:type" content="website">
<meta property="og:locale" content="${english ? 'en_GB' : 'sv_SE'}">
<meta property="og:site_name" content="Björnö Slott">
<meta property="og:title" content="${esc(page.title)}">
<meta property="og:description" content="${esc(page.description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${config.url}/img/dela.jpg">
<meta name="theme-color" content="#ffffff">
<link rel="icon" href="/favicon.png">
<link rel="preload" href="/fonts/alegreya-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/alegreya-sans-latin-500-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/style.css">
<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>
</head>
<body>
<a class="skip" href="#innehall">${english ? 'Skip to content' : 'Hoppa till innehållet'}</a>${consent}
<header class="top"${swedish}>
  <a class="logo" href="/"><img src="/img/logotyp.png" width="640" height="359" alt="Björnö Slott, startsida"></a>
  <nav class="menu" aria-label="Huvudmeny"><ul>${mainMenu}</ul></nav>
  <details class="menu-small"><summary><span class="closed">Meny</span><span class="open">Stäng</span></summary><nav aria-label="Huvudmeny"><ul>${mainMenu}</ul></nav></details>
</header>
${sectionMenu}
<main id="innehall">
${intro}
${body.trim()}
</main>
<footer class="bottom"${swedish}>
  <div>
    <h2>Björnö Slott</h2>
    <p>Björnö Säteri 101<br>395 98 Läckeby</p>
    <p>Björnö Slott AB<br>Org.nr 556788-6360</p>
    <p><a href="/hitta-hit/">Hitta hit och bo över</a></p>
  </div>
  <div>
    <h2>Ring oss</h2>
    <p>Sofia Edlund <a href="tel:+46703312003">070-331 20 03</a><br>Dan Edlund <a href="tel:+46703312004">070-331 20 04</a></p>
    <p><a href="/kontakt/">Skicka en förfrågan</a></p>
  </div>
  <div>
    <h2>Mer</h2>
    <ul>
      <li><a href="/en/" lang="en">In English</a></li>
      <li><a href="https://www.facebook.com/bjornoslott.se/">Nyheter på Facebook</a></li>
      <li><a href="/ridsport/inloggning-stall/">Inloggning för stallkunder</a></li>
      <li><a href="/privacy-policy/">Så hanterar vi personuppgifter</a></li>
      ${config.gtmId ? `<li><button class="link" id="kakval" type="button"${english ? ' lang="en"' : ''} hidden>${english ? 'Cookie settings' : 'Kakinställningar'}</button></li>` : ''}
    </ul>
  </div>
</footer>
<script src="/meny.js" defer></script>
${config.gtmId ? `<script src="/statistik.js" data-gtm="${esc(config.gtmId)}" defer></script>` : ''}
${page.script ? `<script src="/${page.script}" defer></script>` : ''}
${page.pricesUrl ? `<script type="module" src="/priser.mjs" data-priser="${esc(page.pricesUrl)}"></script>` : ''}
</body>
</html>
`;
}
