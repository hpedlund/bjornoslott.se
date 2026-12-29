// Sketches of Logen, drawn as SVG. Units: 36 = about one metre. (0,0) is the barn's corner
// by the bar, and the stage is to the right. Phones get the same sketch turned a quarter
// anticlockwise, so that the labels stay readable.
const LENGTH = 1099;
const DEPTH = 353;
const TABLE = 29; // 160 cm across

const box = (x, y, w, h, kind, label = [], size = 24) => ({ x, y, w, h, kind, label: [label].flat(), size });
const tables = (centres, seats) => centres.map(([x, y]) => ({ x, y, seats }));

const barn = [
  box(0, 0, LENGTH, DEPTH, 'floor'),
  box(1018, 0, 81, DEPTH, 'stage', 'Scen'),
  box(525, -9, 149, 14, 'door'),
  // The bar is fixed, with two fridges behind it
  box(8, 218, 28, 54, 'zone'),
  box(8, 283, 28, 54, 'zone'),
  box(44, 214, 56, 127, 'accent', 'Bar'),
];

const PLANS = {
  oversikt: {
    turnedScale: 1.4,
    text: 'Skiss över logen och gården. Logen är ett långt rum med scen i ena kortänden och en port på långsidan mot gården. På gården står ett träd med ljusslingor. Baren står i andra kortänden. Bakom den, i flygeln, ligger köket med två långbord och en arbetsbänk. Längre bort i flygeln finns ett förråd och tre toaletter, två mindre och en större, med egen dörr från gården.',
    area: [-491, -590, 1604, 957],
    boxes: [
      box(-477, -413, 476, 766, 'other'),
      box(-404, -327, 110, 143, 'room', 'WC', 34),
      box(-294, -327, 110, 143, 'room', 'WC', 34),
      box(-184, -327, 183, 143, 'room', 'WC', 34),
      box(-477, -184, 476, 124, 'other', 'Förråd', 26),
      box(-477, -60, 476, 413, 'room'),
      box(-400, -45, 250, 90, 'text', 'Kök', 40),
      box(-400, 80, 250, 52, 'table'),
      box(-400, 200, 250, 52, 'table'),
      box(-61, -46, 50, 385, 'table'),
      box(-9, -413, 14, 86, 'door'),
      ...barn.map((b) => (b.label[0] ? { ...b, size: 30 } : b)),
      box(160, 90, 400, 170, 'text', ['Logen', '300 m²'], 44),
      box(480, -110, 240, 80, 'text', 'Port', 34),
      box(60, -330, 380, 100, 'text', 'Gården', 44),
    ],
    tree: { x: 739, y: -478, r: 98, label: ['Träd med', 'ljusslingor'], size: 30 },
  },
  mindre: {
    text: 'Skiss över ett mindre bröllop. Närmast scenen står nio runda bord. I mitten, innanför porten, finns kaffe och dessert. I andra halvan finns dansgolv, lounge, gästbok, fotohörna och bar.',
    area: [-14, -20, LENGTH + 28, DEPTH + 34],
    boxes: [
      ...barn,
      box(12, 12, 187, 128, 'zone', 'Fotohörna'),
      box(294, 12, 218, 128, 'zone', ['Lounge', 'och', 'gästbok']),
      box(285, 209, 227, 132, 'dance', 'Dansgolv'),
      box(537, 265, 124, 76, 'zone', ['Kaffe', 'och', 'dessert'], 18),
    ],
    tables: tables([[743, 74], [854, 60], [962, 82], [745, 184], [855, 168], [966, 189], [745, 295], [855, 278], [962, 297]], 6),
  },
  stort: {
    text: 'Skiss över ett bröllop med 160 gäster. Tjugo runda bord med åtta platser står på båda sidor om ett dansgolv i mitten, innanför porten. Baren står i ena kortänden och scenen i den andra.',
    area: [-14, -20, LENGTH + 28, DEPTH + 34],
    boxes: [...barn, box(537, 100, 124, 241, 'dance', 'Dansgolv')],
    tables: tables([[122, 54], [122, 160], ...[242, 354, 466, 731, 846, 961].flatMap((x) => [59, 176, 294].map((y) => [x, y]))], 8),
  },
};

function draw({ text, area, boxes, tables = [], tree, turnedScale = 1 }, turned) {
  const scale = turned ? turnedScale : 1;
  const n = (v) => +v.toFixed(1);
  const at = (x, y) => (turned ? [n(y), n(LENGTH - x)] : [n(x), n(y)]);
  const rect = ({ x, y, w, h }) => (turned ? { x: y, y: LENGTH - x - w, w: h, h: w } : { x, y, w, h });
  const label = (lines, x, y, size, cls = '') => lines.map((line, i) =>
    `<text${cls} x="${n(x)}" y="${n(y + (i - (lines.length - 1) / 2) * size * 1.15 + size * 0.34)}" font-size="${n(size)}">${line}</text>`).join('');
  const shapes = boxes.map((b) => {
    const r = rect(b);
    const shape = b.kind === 'text' ? '' : `<rect class="${b.kind}" x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}"/>`;
    return shape + label(b.label, r.x + r.w / 2, r.y + r.h / 2, b.size * scale, /accent|stage/.test(b.kind) ? ' class="light"' : '');
  });
  const seats = tables.map(({ x, y, seats }) => {
    const [cx, cy] = at(x, y);
    const chairs = Array.from({ length: seats }, (_, i) => {
      const a = (2 * Math.PI * (i + 0.5)) / seats;
      return `<circle class="chair" cx="${n(cx + 40 * Math.cos(a))}" cy="${n(cy + 40 * Math.sin(a))}" r="7"/>`;
    });
    return `${chairs.join('')}<circle class="table" cx="${cx}" cy="${cy}" r="${TABLE}"/>`;
  });
  const [tx, ty] = tree ? at(tree.x, tree.y) : [];
  const crown = tree ? `<circle class="tree" cx="${tx}" cy="${ty}" r="${tree.r}"/>${label(tree.label, tx, ty, tree.size * (turned ? 1.2 : 1))}` : '';
  const [ax, ay, aw, ah] = area;
  const v = rect({ x: ax, y: ay, w: aw, h: ah });
  return `<svg class="plan ${turned ? 'tall' : 'long'}" viewBox="${v.x} ${v.y} ${v.w} ${v.h}" role="img" aria-label="${text}">${shapes.join('')}${seats.join('')}${crown}</svg>`;
}

export const floorPlan = (name) => draw(PLANS[name], false) + draw(PLANS[name], true);
