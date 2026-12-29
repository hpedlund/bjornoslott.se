// Sketches of Logen, drawn as SVG. Units: 36 = about one metre. (0,0) is the barn's corner
// by the bar, and the stage is to the right. Phones get the same sketch turned a quarter
// anticlockwise, so that the labels stay readable.
const LENGTH = 1099;
const DEPTH = 353;
const TABLE = 29; // 160 cm across


// A long table: four tables of 1.8 metres in a row, ten seats on each side
const board = ([x, y]) => ({
  boxes: [0, 1, 2, 3].map((i) => box(x + i * 65, y - 14, 65, 28, 'table')),
  chairs: Array.from({ length: 20 }, (_, i) => [x + 13 + 26 * (i % 10), y + (i < 10 ? -24 : 24)]),
});
const box = (x, y, w, h, kind, label = []) => ({ x, y, w, h, kind, label: [label].flat() });
const tables = (centres, seats) => centres.map(([x, y]) => ({ x, y, seats }));

const barn = [
  box(0, 0, LENGTH, DEPTH, 'floor'),
  box(1018, 0, 81, DEPTH, 'stage', 'Scen'),
  // Wooden floor, except for the crossing between the two large doors
  box(525, 2, 149, DEPTH - 4, 'crossing'),
  box(540, -4, 119, 8, 'door'),
  box(540, DEPTH - 4, 119, 8, 'door'),
  box(212, -4, 70, 8, 'door'),
  box(-4, 148, 8, 52, 'door'), // to the kitchen
  // The bar is fixed, with two fridges behind it
  box(8, 218, 28, 54, 'zone'),
  box(8, 283, 28, 54, 'zone'),
  box(44, 214, 56, 127, 'accent', 'Bar'),
];

const PLANS = {
  oversikt: {
    turnedSize: 34,
    text: 'Skiss över logen och innergården. Logen är ett långt rum med scen i ena kortänden och portar på båda långsidorna. Baren står i andra kortänden. Bakom den, i flygeln, ligger köket med två långbord, kyl, frys och arbetsbänk. Köket har en dörr till logen och en dörr ut. Längre bort i flygeln finns ett förråd och tre toaletter, två mindre och en större, med egen dörr från innergården.',
    area: [-265, -427, 1378, 794],
    boxes: [
      box(-251, -413, 250, 766, 'other'),
      box(-216, -327, 62, 143, 'room', 'WC'),
      box(-154, -327, 62, 143, 'room', 'WC'),
      box(-92, -327, 91, 143, 'room', 'WC'),
      box(-251, -184, 250, 124, 'other', 'Förråd'),
      box(-251, -60, 250, 413, 'room'),
      box(-218, -45, 150, 90, 'text', 'Kök'),
      box(-179, 65, 34, 230, 'table', '5'),
      box(-111, 65, 34, 230, 'table', '5'),
      // The numbers are explained in the list below the sketch, in logen.html.
      // Along the wall to Logen: worktops, fridge, freezer, the door and a counter. The sink and the glass-fronted fridge are opposite
      box(-59, -52, 48, 88, 'table', '1'),
      box(-59, 42, 48, 46, 'table', '2'),
      box(-59, 92, 48, 46, 'table', '3'),
      box(-59, 212, 48, 84, 'table', '4'),
      box(-245, 235, 48, 106, 'table', '7'),
      box(-245, 160, 48, 66, 'table', '6'),
      box(-5, -413, 8, 86, 'door'),
      ...barn.map((b) => (b.kind === 'zone' ? { ...b, label: ['8'] } : b)),
      box(-170, 349, 86, 8, 'door'),
      box(160, 90, 400, 170, 'text', ['Logen', '300 m²']),
      box(480, -90, 240, 60, 'text', 'Port'),
      box(300, -290, 420, 100, 'text', 'Innergården'),
    ],
  },
  mindre: {
    text: 'Skiss över ett mindre bröllop. Närmast scenen står nio runda bord. I mitten, innanför porten, finns kaffe och dessert. I andra halvan finns dansgolv, lounge, gästbok, fotohörna och bar.',
    area: [-14, -20, LENGTH + 28, DEPTH + 34],
    boxes: [
      ...barn,
      box(12, 12, 187, 128, 'zone', 'Fotohörna'),
      box(294, 12, 218, 128, 'zone', ['Lounge och', 'gästbok']),
      box(285, 209, 227, 132, 'dance', 'Dansgolv'),
      box(537, 265, 124, 76, 'zone', ['Kaffe och', 'dessert']),
    ],
    tables: tables([[743, 74], [854, 60], [962, 82], [745, 184], [855, 168], [966, 189], [745, 295], [855, 278], [962, 297]], 6),
  },
  stort: {
    text: 'Skiss över ett bröllop med 160 gäster. Åtta långbord med tjugo platser står på båda sidor om gången mellan portarna. Baren står i ena kortänden med dansgolvet framför sig, och scenen i den andra.',
    area: [-14, -20, LENGTH + 28, DEPTH + 34],
    boxes: [...barn, box(112, 14, 134, 184, 'dance', 'Dansgolv')],
    boards: [258, 715].flatMap((x) => [44, 132, 221, 309].map((y) => [x, y])),
  },
};

function draw({ text, area, boxes, tables = [], boards = [], turnedSize = 17 }, turned) {
  // Chosen so that the text looks equally large in every sketch
  const size = turned ? turnedSize : 22;
  const n = (v) => +v.toFixed(1);
  const at = (x, y) => (turned ? [n(y), n(LENGTH - x)] : [n(x), n(y)]);
  const rect = ({ x, y, w, h }) => (turned ? { x: y, y: LENGTH - x - w, w: h, h: w } : { x, y, w, h });
  const label = (lines, x, y, cls = '') => lines.map((line, i) =>
    `<text${cls} x="${n(x)}" y="${n(y + (i - (lines.length - 1) / 2) * size * 1.15 + size * 0.34)}" font-size="${n(/^\d$/.test(line) ? size * 0.82 : size)}">${line}</text>`).join('');
  const long = boards.map(board);
  const benches = long.flatMap((b) => b.chairs).map(([x, y]) => {
    const [cx, cy] = at(x, y);
    return `<circle class="chair" cx="${cx}" cy="${cy}" r="7"/>`;
  });
  const shapes = [...boxes, ...long.flatMap((b) => b.boxes)].map((b) => {
    const r = rect(b);
    const shape = b.kind === 'text' ? '' : `<rect class="${b.kind}" x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}"/>`;
    return shape + label(b.label, r.x + r.w / 2, r.y + r.h / 2, /accent|stage/.test(b.kind) ? ' class="light"' : '');
  });
  const seats = tables.map(({ x, y, seats }) => {
    const [cx, cy] = at(x, y);
    const chairs = Array.from({ length: seats }, (_, i) => {
      const a = (2 * Math.PI * (i + 0.5)) / seats;
      return `<circle class="chair" cx="${n(cx + 40 * Math.cos(a))}" cy="${n(cy + 40 * Math.sin(a))}" r="7"/>`;
    });
    return `${chairs.join('')}<circle class="table" cx="${cx}" cy="${cy}" r="${TABLE}"/>`;
  });
  const [ax, ay, aw, ah] = area;
  const v = rect({ x: ax, y: ay, w: aw, h: ah });
  return `<svg class="plan ${turned ? 'tall' : 'long'}" viewBox="${v.x} ${v.y} ${v.w} ${v.h}" role="img" aria-label="${text}">${shapes.join('')}${seats.join('')}${benches.join('')}</svg>`;
}

export const floorPlan = (name) => draw(PLANS[name], false) + draw(PLANS[name], true);
