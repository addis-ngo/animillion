import { gameGlobals } from './gameGlobals';

let incomingCanvas: HTMLCanvasElement | null = null;
let outgoingCanvas: HTMLCanvasElement | null = null;
let edgeStripCanvas: HTMLCanvasElement | null = null;

function ensureScratch() {
  if (!incomingCanvas) incomingCanvas = document.createElement('canvas');
  if (!outgoingCanvas) outgoingCanvas = document.createElement('canvas');
  if (!edgeStripCanvas) edgeStripCanvas = document.createElement('canvas');
  return { incoming: incomingCanvas, outgoing: outgoingCanvas, edgeStrip: edgeStripCanvas };
}

export function gradient(
  c: CanvasRenderingContext2D,
  y1: number,
  y2: number,
  stops: Array<[number, string]>,
) {
  const g = c.createLinearGradient(0, y1, 0, y2);
  stops.forEach(([p, color]) => g.addColorStop(p, color));
  return g;
}

export function panorama(
  canvas: HTMLCanvasElement,
  id: number,
  d: number,
  t: number,
  index: number,
  progress: number,
  sky: number,
  scroll = 0,
) {
  const g = gameGlobals();
  const { incoming, outgoing, edgeStrip } = ensureScratch();
  const w = canvas.width;
  const h = 174 + sky;
  const c = canvas.getContext('2d');
  if (!c) return;

  const draw = (target: HTMLCanvasElement, stage: number) => {
    if (target !== canvas && (target.width !== w || target.height !== h)) {
      target.width = w;
      target.height = h;
    }
    const layer = target.getContext('2d');
    if (!layer) return;
    layer.save();
    layer.translate(0, sky);
    const top = g.scene(target, id, d, t, false, null, scroll, stage, true);
    layer.restore();
    if (sky) g.box(0, 0, w, sky, top);
  };

  if (progress <= 0 || index + 1 >= g.routes[id].length) {
    draw(canvas, index);
    return;
  }

  draw(outgoing, index);
  draw(incoming, index + 1);
  const { left, right, span } = g.joinLayout(w, progress);
  c.drawImage(outgoing, left - w, 0);
  c.drawImage(incoming, right, 0);
  if (edgeStrip.width !== 2 || edgeStrip.height !== h) {
    edgeStrip.width = 2;
    edgeStrip.height = h;
  }
  const seam = edgeStrip.getContext('2d');
  if (seam) {
    seam.drawImage(outgoing, w - 1, 0, 1, h, 0, 0, 1, h);
    seam.drawImage(incoming, 0, 0, 1, h, 1, 0, 1, h);
    c.save();
    c.imageSmoothingEnabled = true;
    c.drawImage(edgeStrip, left, 0, span, h);
    c.restore();
  }
  g.setCtx(c);

  const mid = left + Math.floor(span / 2);
  const ground = sky + 142;
  g.box(left, ground, span, 2, g.white);
  g.box(mid - 1, ground + 2, 2, 9, g.ink);
  g.box(mid - 4, ground + 3, 1, 7, '#ffffff40');
  g.box(mid - 1, ground + 13, 2, 5, g.ink);
  if (index % 2 === 0) {
    g.box(mid - 5, ground - 8, 10, 8, g.ink);
    g.box(mid - 3, ground - 7, 5, 6, '#49526a');
    g.box(mid - 2, ground - 69, 4, 62, g.ink);
    g.box(mid - 1, ground - 67, 1, 58, '#707892');
    g.box(mid - 6, ground - 80, 12, 13, g.ink);
    g.box(mid - 4, ground - 79, 8, 9, '#ffce78');
    g.box(mid - 2, ground - 78, 4, 7, '#fff8da');
    for (let i = 0; i < 5; i++) g.box(mid - 2 - i, ground - 85 + i, 4 + i * 2, 1, g.ink);
    g.box(mid - 8, ground - 81, 16, 2, g.ink);
  } else {
    g.box(mid - 2, ground - 55, 5, 55, '#392c40');
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 23; j++) {
        const radius = Math.floor(j * (0.37 + i * 0.085));
        const y = ground - 75 + i * 10 + j;
        g.box(mid - radius, y, 2 * radius + 1, 1, '#173443');
        g.box(mid - radius, y, radius, 1, j % 4 ? '#2a5857' : '#396758');
      }
  }
  for (let i = -2; i <= 2; i++) {
    const x = mid + i * 5;
    const y = ground - 3 - ((i * i + index) % 4);
    g.dot(x, y, 5, '#233447', 3);
    g.box(x - 3, y - 2, 5, 1, '#647275');
  }
}
