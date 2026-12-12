/** Words on the cards, translated by the page. The code on them is code, the same in every language. */
export interface CardLabels {
  dashboard: string;
  code: string;
  chip: string;
  cloud: string;
  api: string;
  online: string;
}

type Ctx = CanvasRenderingContext2D;
export const ART_W = 1024;
export const ART_H = 646;
const PAD = 64;

const SANS = '"Plus Jakarta Sans", "Noto Sans Thai", sans-serif';
const MONO = '"JetBrains Mono", "Noto Sans Thai", monospace';

function text(
  c: Ctx,
  s: string,
  x: number,
  y: number,
  font: string,
  fill: string,
  align: CanvasTextAlign = 'left',
) {
  c.font = font;
  c.fillStyle = fill;
  c.textAlign = align;
  c.fillText(s, x, y);
}

function box(c: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string) {
  c.fillStyle = fill;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
}

/** Faint waves, like the print on a bank card. */
function waves(c: Ctx, stroke: string) {
  c.strokeStyle = stroke;
  c.lineWidth = 1.5;
  for (let k = 0; k < 14; k++) {
    c.beginPath();
    for (let x = 0; x <= ART_W; x += 12) {
      const y = 330 + k * 11 + Math.sin(x / 120 + k * 0.28) * (46 - k * 2) + Math.sin(x / 47) * 9;
      if (x) c.lineTo(x, y);
      else c.moveTo(x, y);
    }
    c.stroke();
  }
}

function path(c: Ctx, points: [number, number][], stroke: string, width: number) {
  c.strokeStyle = stroke;
  c.lineWidth = width;
  c.lineCap = c.lineJoin = 'round';
  c.beginPath();
  points.forEach(([x, y], k) => (k ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.stroke();
}

function dot(c: Ctx, x: number, y: number, r: number, fill: string) {
  c.fillStyle = fill;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
}

/** One line of code: pieces of text one after the other, each in its own colour. */
function code(c: Ctx, x: number, y: number, size: number, pieces: [words: string, fill: string][]) {
  for (const [words, fill] of pieces) {
    text(c, words, x, y, `500 ${size}px ${MONO}`, fill);
    x += c.measureText(words).width;
  }
}

function brand(c: Ctx, ink: string, kind: string, dim: string) {
  text(c, 'Vendora', PAD, 112, `800 46px ${SANS}`, ink);
  text(c, kind, ART_W - PAD, 108, `600 30px ${SANS}`, dim, 'right');
}

export interface CardStyle {
  base: string;
  metalness: number;
  roughness: number;
  draw: (c: Ctx, l: CardLabels) => void;
}

/** Five pieces of software: dashboard, code, chip, cloud, API. The cards repeat them in this order. */
export const CARD_STYLES: CardStyle[] = [
  {
    base: '#5b4df8',
    metalness: 0.1,
    roughness: 0.45,
    draw(c, l) {
      waves(c, 'rgba(255,255,255,.1)');
      brand(c, '#fff', l.dashboard, 'rgba(255,255,255,.9)');
      // An app window: menu on the left, a chart on the right.
      box(c, PAD, 168, ART_W - PAD * 2, 414, 34, '#fff');
      box(c, PAD, 168, 208, 414, 34, '#15112f');
      [0, 1, 2].forEach((k) => dot(c, PAD + 40 + k * 32, 212, 10, ['#ff7a8a', '#ffc65c', '#c4f14e'][k]!));
      [0, 1, 2, 3].forEach((k) =>
        box(
          c,
          PAD + 30,
          268 + k * 68,
          k === 1 ? 148 : 112,
          30,
          15,
          k === 1 ? '#c4f14e' : 'rgba(255,255,255,.2)',
        ),
      );
      const floor = 540;
      [0, 1, 2].forEach((k) =>
        path(
          c,
          [
            [318, floor - 110 * k - 60],
            [ART_W - PAD - 44, floor - 110 * k - 60],
          ],
          '#ece9fb',
          4,
        ),
      );
      [120, 178, 146, 226, 196, 300].forEach((h, k) =>
        box(c, 326 + k * 98, floor - h, 62, h, 14, k === 5 ? '#5b4df8' : '#c9c2fc'),
      );
    },
  },
  {
    base: '#17181f',
    metalness: 0.35,
    roughness: 0.5,
    draw(c, l) {
      brand(c, '#fff', l.code, 'rgba(255,255,255,.75)');
      const [plain, word, name, string] = ['#e7e6f2', '#a99fff', '#7fd6ff', '#c4f14e'];
      const lines: [string, string][][] = [
        [
          ['const ', word],
          ['shop ', name],
          ['= open({', plain],
        ],
        [
          ['  type', name],
          [': ', plain],
          ["'QUEUE'", string],
          [',', plain],
        ],
        [
          ['  lang', name],
          [': [', plain],
          ["'th'", string],
          [', ', plain],
          ["'en'", string],
          [']', plain],
        ],
        [['});', plain]],
        [
          ['await ', word],
          ['shop', name],
          ['.publish();', plain],
        ],
      ];
      // In the fan only the right side of a card shows, so it has a mark of its own.
      text(c, '</>', ART_W - PAD, 282, `700 112px ${MONO}`, '#c4f14e', 'right');
      lines.forEach((pieces, k) => {
        const y = 226 + k * 84;
        text(c, String(k + 1), PAD + 28, y, `500 38px ${MONO}`, 'rgba(255,255,255,.3)', 'right');
        code(c, PAD + 72, y, 50, pieces);
      });
    },
  },
  {
    base: '#c5c9d6',
    metalness: 0.75,
    roughness: 0.38,
    draw(c, l) {
      const ink = '#15182a';
      const [cx, cy, half] = [ART_W / 2, 372, 132];
      // Tracks run straight out of the chip, then bend away from its middle.
      for (const side of [-1, 1])
        for (let k = 0; k < 5; k++) {
          const off = (k - 2) * 50;
          const y = cy + off;
          const end = cy + off * 1.7;
          const bend = 120 + Math.abs(k - 2) * 34;
          const far = 400 - Math.abs(k - 2) * 26;
          path(
            c,
            [
              [cx + side * half, y],
              [cx + side * (half + bend - 60), y],
              [cx + side * (half + bend), end],
              [cx + side * far, end],
            ],
            '#4a5070',
            8,
          );
          dot(c, cx + side * far, end, 15, k === 2 ? '#5b4df8' : ink);
        }
      for (const side of [-1, 1])
        for (let k = 0; k < 5; k++)
          box(c, cx + (k - 2) * 50 - 9, side < 0 ? cy - half - 26 : cy + half - 4, 18, 30, 6, '#4a5070');
      box(c, cx - half, cy - half, half * 2, half * 2, 34, ink);
      box(c, cx - 92, cy - 92, 184, 184, 24, '#5b4df8');
      path(
        c,
        [
          [cx - 46, cy - 38],
          [cx, cy + 44],
          [cx + 46, cy - 38],
        ],
        '#fff',
        26,
      );
      brand(c, ink, l.chip, '#3a4058');
    },
  },
  {
    base: '#3b2473',
    metalness: 0.25,
    roughness: 0.42,
    draw(c, l) {
      waves(c, 'rgba(255,255,255,.08)');
      brand(c, '#fff', l.cloud, 'rgba(255,255,255,.85)');
      const [cx, cy] = [ART_W / 2 - 34, 330];
      const screens: [x: number, y: number, w: number, h: number][] = [
        [PAD + 10, 236, 112, 190],
        [ART_W - PAD - 250, 250, 240, 160],
      ];
      for (const [x, y, w, h] of screens) {
        c.setLineDash([4, 22]);
        path(
          c,
          [
            [x < cx ? x + w + 24 : x - 24, y + h / 2],
            [x < cx ? cx - 190 : cx + 190, cy + 10],
          ],
          '#c4f14e',
          9,
        );
        c.setLineDash([]);
        box(c, x, y, w, h, 24, '#fff');
        box(c, x + 12, y + 12, w - 24, h - 24, 14, '#5b4df8');
        box(c, x + 28, y + 34, (w - 56) * 0.9, 14, 7, '#fff');
        box(c, x + 28, y + 62, (w - 56) * 0.6, 14, 7, 'rgba(255,255,255,.6)');
      }
      // The cloud: three circles on a rounded bar.
      dot(c, cx - 74, cy, 70, '#fff');
      dot(c, cx + 14, cy - 44, 98, '#fff');
      dot(c, cx + 100, cy + 8, 62, '#fff');
      box(c, cx - 144, cy - 4, 306, 76, 38, '#fff');
      path(
        c,
        [
          [cx - 38, cy + 2],
          [cx - 2, cy + 36],
          [cx + 62, cy - 42],
        ],
        '#5b4df8',
        22,
      );
      dot(c, PAD + 18, 556, 15, '#c4f14e');
      text(c, l.online, PAD + 52, 572, `600 48px ${SANS}`, '#fff');
    },
  },
  {
    base: '#e9e3d6',
    metalness: 0,
    roughness: 0.85,
    draw(c, l) {
      const [ink, soft, violet] = ['#231d33', '#5d5668', '#4a3ce2'];
      brand(c, ink, l.api, soft);
      box(c, PAD, 168, ART_W - PAD * 2, 98, 26, '#231d33');
      code(c, PAD + 34, 232, 44, [
        ['POST ', '#c4f14e'],
        ['/orders', '#fff'],
      ]);
      text(c, '201', ART_W - PAD - 34, 232, `700 46px ${MONO}`, '#c4f14e', 'right');
      code(c, PAD, 346, 50, [['{', soft]]);
      code(c, PAD, 420, 50, [
        ['  "queue"', violet],
        [': ', soft],
        ['"A042"', ink],
        [',', soft],
      ]);
      code(c, PAD, 494, 50, [
        ['  "status"', violet],
        [': ', soft],
        ['"READY"', ink],
      ]);
      code(c, PAD, 568, 50, [['}', soft]]);
    },
  },
];

export function drawCard(style: CardStyle, labels: CardLabels): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = ART_W;
  canvas.height = ART_H;
  const c = canvas.getContext('2d');
  if (!c) throw new Error('no 2d canvas');
  c.fillStyle = style.base;
  c.fillRect(0, 0, ART_W, ART_H);
  style.draw(c, labels);
  return canvas;
}
