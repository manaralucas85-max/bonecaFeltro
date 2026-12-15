import { StitchKind } from './types';

export const TAU = Math.PI * 2;

export const Y = {
  cream: '#F6E7CE',
  beige: '#E3CBA5',
  terra: '#C4623C',
  mustard: '#E0A32E',
  olive: '#7C8B4B',
  petrol: '#2E6B78',
  rose: '#D98A93',
  brown: '#7A4A2E',
  gold: '#D9A441',
  skin: '#F3D7B8',
  ink: '#3E2A1E',
  honey: '#B07A3C',
  copper: '#C56A3A',
  red: '#C0392B',
  wood: '#A9743F',
  blush: '#E79AA0',
} as const;

export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
export const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
export const easeOutBack = (t: number) => {
  const c1 = 1.9;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

export function mulberry32(seed: number) {
  let a = seed;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let activeRng = mulberry32(20261215);
export function setSeed(seed: number) {
  activeRng = mulberry32(seed);
}
export const rr = (a: number, b: number) => a + activeRng() * (b - a);
export const pickS = <T,>(arr: readonly T[]): T => arr[Math.floor(activeRng() * arr.length)];
export const pickR = <T,>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];

export function hex2rgb(h: string): [number, number, number] {
  let clean = h.replace('#', '');
  if (clean.length === 3) {
    clean = clean
      .split('')
      .map((c) => c + c)
      .join('');
  }
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

export function rgb2hex(r: number, g: number, b: number): string {
  return (
    '#' +
    [r, g, b]
      .map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0'))
      .join('')
  );
}

export function shade(h: string, a: number): string {
  const [r, g, b] = hex2rgb(h);
  if (a >= 0) {
    return rgb2hex(r + (255 - r) * a, g + (255 - g) * a, b + (255 - b) * a);
  }
  const k = 1 + a;
  return rgb2hex(r * k, g * k, b * k);
}

export function rgba(h: string, a: number): string {
  const [r, g, b] = hex2rgb(h);
  return `rgba(${r},${g},${b},${a})`;
}

export function mixc(a: string, b: string, t: number): string {
  const A = hex2rgb(a);
  const B = hex2rgb(b);
  return rgb2hex(lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t));
}

export function createCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  return c;
}

export const fmtTime = (s: number): string => {
  const safe = Math.max(0, s);
  const m = Math.floor(safe / 60);
  const x = Math.floor(safe % 60);
  return String(m).padStart(2, '0') + ':' + String(x).padStart(2, '0');
};

export const renderStyleState = {
  relief: 1,
  shadow: 1,
};

const tileCache = new Map<string, HTMLCanvasElement>();
const patternCache = new WeakMap<CanvasRenderingContext2D, Map<string, CanvasPattern>>();

export function stitchTile(color: string, kind: StitchKind): HTMLCanvasElement {
  const key = `${color}|${kind}`;
  const existing = tileCache.get(key);
  if (existing) return existing;

  let w = 26;
  let h = 22;
  if (kind === 'dc') {
    w = 20;
    h = 27;
  } else if (kind === 'chain') {
    w = 24;
    h = 13;
  } else if (kind === 'lace') {
    w = 32;
    h = 32;
  } else if (kind === 'weave') {
    w = 14;
    h = 14;
  }

  const c = createCanvas(w, h);
  const t = c.getContext('2d')!;
  const hi = shade(color, 0.3);
  const lo = shade(color, -0.28);
  const mid = shade(color, 0.08);
  t.lineCap = 'round';
  t.lineJoin = 'round';

  if (kind === 'sc') {
    const st = (x: number, y: number) => {
      t.strokeStyle = lo;
      t.lineWidth = 5.6;
      t.beginPath();
      t.moveTo(x - 7, y - 6);
      t.lineTo(x, y + 4);
      t.lineTo(x + 7, y - 6);
      t.stroke();

      t.strokeStyle = hi;
      t.lineWidth = 3;
      t.beginPath();
      t.moveTo(x - 6.4, y - 7.6);
      t.lineTo(x - 0.4, y + 2);
      t.lineTo(x + 6.6, y - 7.6);
      t.stroke();

      t.strokeStyle = mid;
      t.lineWidth = 2.3;
      t.beginPath();
      t.ellipse(x, y - 7.4, 7, 3.1, 0, Math.PI * 0.06, Math.PI * 0.94, true);
      t.stroke();
    };
    st(6.5, 6);
    st(19.5, 6);
    st(0, 17);
    st(13, 17);
    st(26, 17);
  } else if (kind === 'dc') {
    const post = (x: number, y: number) => {
      t.strokeStyle = lo;
      t.lineWidth = 7.4;
      t.beginPath();
      t.moveTo(x, y + 1);
      t.lineTo(x, y + 18);
      t.stroke();

      t.strokeStyle = hi;
      t.lineWidth = 3.2;
      t.beginPath();
      t.moveTo(x - 1.7, y + 2);
      t.lineTo(x - 1.7, y + 16);
      t.stroke();

      t.strokeStyle = mid;
      t.lineWidth = 2;
      t.beginPath();
      for (let k = 0; k < 3; k++) {
        t.moveTo(x - 4.4, y + 4 + k * 5);
        t.lineTo(x + 4.4, y + 2.4 + k * 5);
      }
      t.stroke();

      t.strokeStyle = hi;
      t.lineWidth = 2.4;
      t.beginPath();
      t.ellipse(x, y, 5, 3, 0, 0, TAU);
      t.stroke();
    };
    post(5, 3);
    post(15, 3);
    t.strokeStyle = lo;
    t.lineWidth = 2.2;
    t.beginPath();
    t.moveTo(0, 24);
    t.lineTo(w, 24);
    t.stroke();
    t.strokeStyle = hi;
    t.lineWidth = 1.4;
    t.beginPath();
    t.moveTo(0, 22.6);
    t.lineTo(w, 22.6);
    t.stroke();
  } else if (kind === 'chain') {
    const ring = (x: number, y: number) => {
      t.strokeStyle = lo;
      t.lineWidth = 4.6;
      t.beginPath();
      t.ellipse(x, y, 7, 4.6, -0.25, 0, TAU);
      t.stroke();
      t.strokeStyle = hi;
      t.lineWidth = 2.1;
      t.beginPath();
      t.ellipse(x - 0.6, y - 0.9, 6, 3.7, -0.25, 0, TAU);
      t.stroke();
    };
    ring(6, 6.5);
    ring(18, 6.5);
    ring(-6, 6.5);
  } else if (kind === 'lace') {
    t.strokeStyle = lo;
    t.lineWidth = 3.4;
    t.beginPath();
    t.arc(8, 8, 6, 0, TAU);
    t.stroke();
    t.beginPath();
    t.arc(24, 24, 6, 0, TAU);
    t.stroke();
    t.strokeStyle = hi;
    t.lineWidth = 1.7;
    t.beginPath();
    t.arc(8, 7, 6, 0, TAU);
    t.stroke();
    t.beginPath();
    t.arc(24, 23, 6, 0, TAU);
    t.stroke();
    t.strokeStyle = mid;
    t.lineWidth = 2.6;
    t.beginPath();
    t.moveTo(13, 11);
    t.lineTo(19, 20);
    t.moveTo(0, 24);
    t.lineTo(4, 14);
    t.moveTo(28, 4);
    t.lineTo(32, 14);
    t.stroke();
    t.strokeStyle = lo;
    t.lineWidth = 2;
    t.beginPath();
    t.moveTo(2, 30);
    t.lineTo(30, 2);
    t.stroke();
  } else {
    t.strokeStyle = rgba(shade(color, -0.18), 0.5);
    t.lineWidth = 3;
    t.beginPath();
    t.moveTo(0, 3.5);
    t.lineTo(w, 3.5);
    t.moveTo(0, 10.5);
    t.lineTo(w, 10.5);
    t.stroke();
    t.strokeStyle = rgba(shade(color, 0.22), 0.45);
    t.lineWidth = 3;
    t.beginPath();
    t.moveTo(3.5, 0);
    t.lineTo(3.5, h);
    t.moveTo(10.5, 0);
    t.lineTo(10.5, h);
    t.stroke();
  }

  tileCache.set(key, c);
  return c;
}

export function getPat(ctx: CanvasRenderingContext2D, color: string, kind: StitchKind): CanvasPattern {
  let map = patternCache.get(ctx);
  if (!map) {
    map = new Map();
    patternCache.set(ctx, map);
  }
  const key = `${color}|${kind}`;
  const found = map.get(key);
  if (found) return found;
  const p = ctx.createPattern(stitchTile(color, kind), 'repeat')!;
  map.set(key, p);
  return p;
}

export type Pt = [number, number];

export function smoothPath(pts: Pt[], closed = true): Path2D {
  const p = new Path2D();
  const n = pts.length;
  if (n < 3) return p;
  const at = (i: number) => pts[((i % n) + n) % n];
  const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

  if (closed) {
    const m0 = mid(at(0), at(1));
    p.moveTo(m0[0], m0[1]);
    for (let i = 1; i <= n; i++) {
      const cu = at(i);
      const nx = at(i + 1);
      const m = mid(cu, nx);
      p.quadraticCurveTo(cu[0], cu[1], m[0], m[1]);
    }
    p.closePath();
  } else {
    p.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < n - 1; i++) {
      const m = mid(pts[i], pts[i + 1]);
      p.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]);
    }
    p.lineTo(pts[n - 1][0], pts[n - 1][1]);
  }
  return p;
}

export function ellPts(cx: number, cy: number, rx: number, ry: number, n = 22, wob = 0): Pt[] {
  const a: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * TAU;
    const k = 1 + (wob ? Math.sin(t * 5) * wob : 0);
    a.push([cx + Math.cos(t) * rx * k, cy + Math.sin(t) * ry * k]);
  }
  return a;
}

export function boundsOf(pts: Pt[]): [number, number, number, number] {
  let x0 = 1e9;
  let y0 = 1e9;
  let x1 = -1e9;
  let y1 = -1e9;
  for (const p of pts) {
    x0 = Math.min(x0, p[0]);
    y0 = Math.min(y0, p[1]);
    x1 = Math.max(x1, p[0]);
    y1 = Math.max(y1, p[1]);
  }
  return [x0, y0, x1, y1];
}

export interface YarnFillOptions {
  color: string;
  lw?: number;
  sb?: number;
  sy?: number;
  tex?: number;
  kind?: StitchKind;
  shadow?: boolean;
  rule?: CanvasFillRule;
  bounds?: [number, number, number, number];
}

export function yarnFill(ctx: CanvasRenderingContext2D, path: Path2D, o: YarnFillOptions) {
  const rule = o.rule || 'nonzero';
  const b = o.bounds || [-200, -200, 200, 200];
  ctx.save();
  if (o.shadow !== false) {
    ctx.shadowColor = `rgba(70,42,24,${0.26 * renderStyleState.shadow})`;
    ctx.shadowBlur = o.sb || 20;
    ctx.shadowOffsetY = o.sy || 9;
  }
  ctx.fillStyle = o.color;
  ctx.fill(path, rule);
  ctx.restore();

  ctx.save();
  ctx.clip(path, rule);
  ctx.globalAlpha = clamp((o.tex == null ? 0.92 : o.tex) * renderStyleState.relief, 0, 1);
  ctx.fillStyle = getPat(ctx, o.color, o.kind || 'sc');
  ctx.fillRect(b[0] - 4, b[1] - 4, b[2] - b[0] + 8, b[3] - b[1] + 8);
  ctx.globalAlpha = 1;

  const lg = ctx.createLinearGradient(b[0], b[1], b[2] * 0.55, b[3]);
  lg.addColorStop(0, rgba('#FFF7E8', 0.24));
  lg.addColorStop(0.45, rgba('#FFF7E8', 0));
  lg.addColorStop(1, rgba('#3A2114', 0.28));
  ctx.fillStyle = lg;
  ctx.fillRect(b[0] - 4, b[1] - 4, b[2] - b[0] + 8, b[3] - b[1] + 8);

  const cx = b[0] + (b[2] - b[0]) * 0.34;
  const cy = b[1] + (b[3] - b[1]) * 0.24;
  const R = Math.max(b[2] - b[0], b[3] - b[1]) * 0.75;
  const rg = ctx.createRadialGradient(cx, cy, 3, cx, cy, R);
  rg.addColorStop(0, rgba('#FFF3DE', 0.3));
  rg.addColorStop(1, rgba('#FFF3DE', 0));
  ctx.fillStyle = rg;
  ctx.fillRect(b[0] - 4, b[1] - 4, b[2] - b[0] + 8, b[3] - b[1] + 8);
  ctx.restore();

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = shade(o.color, -0.36);
  ctx.lineWidth = o.lw || 5;
  ctx.stroke(path);
  ctx.setLineDash([7, 7]);
  ctx.lineWidth = (o.lw || 5) * 0.5;
  ctx.strokeStyle = rgba(shade(o.color, 0.45), 0.8);
  ctx.stroke(path);
  ctx.setLineDash([]);
  ctx.restore();
}

export function blob(ctx: CanvasRenderingContext2D, pts: Pt[], o: YarnFillOptions): Path2D {
  const p = smoothPath(pts, true);
  yarnFill(ctx, p, { ...o, bounds: boundsOf(pts) });
  return p;
}

export function fuzzEdge(ctx: CanvasRenderingContext2D, pts: Pt[], color: string, n: number) {
  ctx.save();
  ctx.strokeStyle = rgba(shade(color, 0.42), 0.5);
  ctx.lineWidth = 1.7;
  ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const i0 = Math.floor(activeRng() * pts.length);
    const a = pts[i0];
    const b = pts[(i0 + 1) % pts.length];
    const t = activeRng();
    const x = lerp(a[0], b[0], t);
    const y = lerp(a[1], b[1], t);
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const L2 = Math.hypot(dx, dy) || 1;
    const nx = dy / L2;
    const ny = -dx / L2;
    const s = activeRng() < 0.5 ? 1 : -1;
    const L = rr(4, 11);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(
      x + nx * s * L * 0.6 + rr(-3, 3),
      y + ny * s * L * 0.6 + rr(-3, 3),
      x + nx * s * L + rr(-4, 4),
      y + ny * s * L + rr(-4, 4)
    );
    ctx.stroke();
  }
  ctx.restore();
}

export function picotEdge(
  ctx: CanvasRenderingContext2D,
  pts: Pt[],
  color: string,
  step: number,
  r: number
) {
  ctx.save();
  ctx.fillStyle = shade(color, 0.12);
  ctx.strokeStyle = shade(color, -0.3);
  ctx.lineWidth = 2;
  let acc = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let s = acc;
    while (s < d) {
      const t = s / d;
      const x = lerp(a[0], b[0], t);
      const y = lerp(a[1], b[1], t);
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fill();
      ctx.stroke();
      s += step;
    }
    acc = s - d;
  }
  ctx.restore();
}

export function stitchLine(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: string,
  lw = 4
) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = shade(color, -0.3);
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.setLineDash([6, 6]);
  ctx.strokeStyle = rgba(shade(color, 0.45), 0.85);
  ctx.lineWidth = lw * 0.5;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

export function crochetFlower(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  petal: string,
  center: string,
  n = 6
) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    const px = x + Math.cos(a) * r * 0.62;
    const py = y + Math.sin(a) * r * 0.62;
    const pts = ellPts(px, py, r * 0.46, r * 0.34, 14, 0.05);
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(a);
    ctx.translate(-px, -py);
    blob(ctx, pts, { color: petal, lw: 3, sb: 8, sy: 4, tex: 0.85 });
    ctx.restore();
  }
  const cp = ellPts(x, y, r * 0.36, r * 0.36, 16, 0.04);
  blob(ctx, cp, { color: center, lw: 3, sb: 6, sy: 3 });
  ctx.save();
  ctx.fillStyle = shade(center, -0.35);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + 0.4;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * r * 0.14, y + Math.sin(a) * r * 0.14, r * 0.055, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

export function pompon(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  ctx.save();
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 34; i++) {
    const a = activeRng() * TAU;
    const l = r * rr(0.55, 1.05);
    ctx.strokeStyle = rgba(shade(color, rr(-0.2, 0.4)), 0.9);
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * 0.15, y + Math.sin(a) * r * 0.15);
    ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    ctx.stroke();
  }
  const rg = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 1, x, y, r);
  rg.addColorStop(0, rgba(shade(color, 0.5), 0.85));
  rg.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = rg;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  ctx.restore();
}

export function woodButton(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  const pts = ellPts(x, y, r, r, 18, 0.03);
  blob(ctx, pts, { color, lw: 3, sb: 8, sy: 4, tex: 0.5, kind: 'weave' });
  ctx.save();
  ctx.strokeStyle = rgba(shade(color, -0.45), 0.8);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.72, 0, TAU);
  ctx.stroke();
  ctx.fillStyle = shade(color, -0.5);
  const d = r * 0.26;
  (
    [
      [-d, -d],
      [d, -d],
      [-d, d],
      [d, d],
    ] as const
  ).forEach((o) => {
    ctx.beginPath();
    ctx.arc(x + o[0], y + o[1], r * 0.12, 0, TAU);
    ctx.fill();
  });
  ctx.strokeStyle = rgba(Y.cream, 0.85);
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(x - d, y - d);
  ctx.lineTo(x + d, y + d);
  ctx.moveTo(x + d, y - d);
  ctx.lineTo(x - d, y + d);
  ctx.stroke();
  ctx.restore();
}

export function yarnBall(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  const pts = ellPts(x, y, r, r * 0.96, 24, 0.03);
  blob(ctx, pts, { color, lw: 4, sb: 16, sy: 8, tex: 0.7, kind: 'weave' });
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(x, y, r * 0.98, r * 0.94, 0, 0, TAU);
  ctx.clip();
  ctx.lineCap = 'round';
  for (let k = 0; k < 5; k++) {
    ctx.strokeStyle = rgba(shade(color, k % 2 ? 0.3 : -0.24), 0.85);
    ctx.lineWidth = r * 0.11;
    ctx.beginPath();
    ctx.ellipse(x, y, r * (0.35 + k * 0.16), r * (0.95 - k * 0.06), k * 0.62, 0, TAU);
    ctx.stroke();
  }
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = shade(color, 0.15);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + r * 0.7, y + r * 0.5);
  ctx.quadraticCurveTo(x + r * 1.6, y + r * 0.9, x + r * 2.2, y + r * 0.3);
  ctx.stroke();
  ctx.restore();
}

export function basket(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  const pts: Pt[] = [
    [x - w / 2, y - h / 2],
    [x + w / 2, y - h / 2],
    [x + w * 0.42, y + h / 2],
    [x - w * 0.42, y + h / 2],
  ];
  blob(ctx, pts, { color: '#C89A5E', lw: 5, kind: 'weave', tex: 0.8 });
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y - h / 2);
  ctx.lineTo(x + w / 2, y - h / 2);
  ctx.lineTo(x + w * 0.42, y + h / 2);
  ctx.lineTo(x - w * 0.42, y + h / 2);
  ctx.closePath();
  ctx.clip();
  ctx.strokeStyle = rgba('#8A6132', 0.55);
  ctx.lineWidth = 5;
  for (let i = 0; i < 9; i++) {
    const yy = y - h / 2 + i * (h / 8);
    ctx.beginPath();
    ctx.moveTo(x - w / 2, yy);
    ctx.lineTo(x + w / 2, yy);
    ctx.stroke();
  }
  ctx.strokeStyle = rgba('#E7C58C', 0.5);
  ctx.lineWidth = 4;
  for (let i = 0; i < 12; i++) {
    const xx = x - w / 2 + i * (w / 11);
    ctx.beginPath();
    ctx.moveTo(xx, y - h / 2);
    ctx.lineTo(xx + (xx - x) * -0.16, y + h / 2);
    ctx.stroke();
  }
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = '#A87B44';
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.ellipse(x, y - h / 2, w / 2, h * 0.14, 0, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = rgba('#E7C58C', 0.7);
  ctx.lineWidth = 5;
  ctx.setLineDash([9, 9]);
  ctx.beginPath();
  ctx.ellipse(x, y - h / 2, w / 2, h * 0.14, 0, 0, TAU);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

export function hookTool(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  len: number,
  rot: number,
  color: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.strokeStyle = color;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(len, 0);
  ctx.stroke();
  ctx.strokeStyle = shade(color, 0.35);
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(6, -3);
  ctx.lineTo(len - 14, -3);
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(len + 2, -7, 9, Math.PI * 0.15, Math.PI * 1.35);
  ctx.stroke();
  ctx.restore();
}

export function scissors(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  rot: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(s, s);
  ctx.strokeStyle = '#C9C2B4';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-60, -16);
  ctx.lineTo(48, 10);
  ctx.moveTo(-60, 16);
  ctx.lineTo(48, -10);
  ctx.stroke();
  ctx.strokeStyle = Y.gold;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.ellipse(-78, -26, 20, 15, -0.4, 0, TAU);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(-78, 26, 20, 15, 0.4, 0, TAU);
  ctx.stroke();
  ctx.fillStyle = Y.brown;
  ctx.beginPath();
  ctx.arc(6, 0, 7, 0, TAU);
  ctx.fill();
  ctx.restore();
}

export function doily(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  color: string
) {
  ctx.save();
  const p = new Path2D();
  p.ellipse(x, y, rx, ry, 0, 0, TAU);
  yarnFill(ctx, p, {
    color,
    lw: 4,
    sb: 24,
    sy: 10,
    kind: 'lace',
    tex: 0.75,
    bounds: [x - rx, y - ry, x + rx, y + ry],
  });
  ctx.strokeStyle = rgba(shade(color, -0.22), 0.6);
  ctx.lineWidth = 3;
  for (let k = 1; k <= 3; k++) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx * (1 - k * 0.2), ry * (1 - k * 0.2), 0, 0, TAU);
    ctx.stroke();
  }
  ctx.fillStyle = shade(color, 0.1);
  ctx.strokeStyle = shade(color, -0.25);
  ctx.lineWidth = 2;
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * TAU;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * rx, y + Math.sin(a) * ry, 9, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

export function bunting(
  ctx: CanvasRenderingContext2D,
  y: number,
  cols: string[],
  sag: number,
  width = 1080
) {
  ctx.save();
  ctx.strokeStyle = Y.brown;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-20, y);
  ctx.quadraticCurveTo(width / 2, y + sag, width + 20, y);
  ctx.stroke();
  const n = Math.max(13, Math.round((width / 1080) * 14));
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const px = lerp(-20, width + 20, t);
    const py = (1 - t) * (1 - t) * y + 2 * (1 - t) * t * (y + sag) + t * t * y;
    const c = cols[i % cols.length];
    const pts: Pt[] = [
      [px - 32, py],
      [px + 32, py],
      [px, py + 62],
    ];
    blob(ctx, pts, { color: c, lw: 3, sb: 10, sy: 5, tex: 0.8 });
  }
  ctx.restore();
}

export function plantPot(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const pot: Pt[] = [
    [-52, 0],
    [52, 0],
    [40, 86],
    [-40, 86],
  ];
  blob(ctx, pot, { color: Y.terra, lw: 4, kind: 'sc', tex: 0.8 });
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI / 2 + (i - 3) * 0.36;
    const L = rr(90, 150);
    const pts = ellPts(Math.cos(a) * L * 0.55, Math.sin(a) * L * 0.55, L * 0.42, L * 0.16, 14, 0.06);
    ctx.save();
    ctx.translate(Math.cos(a) * L * 0.55, Math.sin(a) * L * 0.55);
    ctx.rotate(a);
    ctx.translate(-Math.cos(a) * L * 0.55, -Math.sin(a) * L * 0.55);
    blob(ctx, pts, { color: i % 2 ? Y.olive : shade(Y.olive, -0.14), lw: 3, sb: 8, sy: 4 });
    ctx.restore();
  }
  ctx.restore();
}
