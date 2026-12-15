import { CrochetPiece, DollBaseId, DollExpression, Matrix2D, SpriteAsset } from './types';
import {
  Pt,
  TAU,
  Y,
  blob,
  clamp,
  createCanvas,
  crochetFlower,
  ellPts,
  fuzzEdge,
  lerp,
  picotEdge,
  pompon,
  rgba,
  rr,
  setSeed,
  shade,
  smoothPath,
  stitchLine,
  woodButton,
} from './textures';
import {
  DOLL_BASES,
  drawDollBaseExtras,
  drawExpressionMouthAndSpecialEyes,
} from './paperAndDolls';
import { registerExtraWardrobe } from './petsAndWardrobeExtra';

export const HEAD_Y = -540;
export const NECK_Y = -360;
export const FACE = { rx: 142, ry: 152, cy: 40 };

export interface DollSprites {
  head?: SpriteAsset;
  torso?: SpriteAsset;
  underwear?: SpriteAsset;
  arm?: SpriteAsset;
  leg?: SpriteAsset;
}

export const SPR: DollSprites = {};

export function makeSprite(
  bounds: [number, number, number, number],
  draw: (ctx: CanvasRenderingContext2D) => void
): SpriteAsset {
  const pad = 46;
  const w = bounds[2] - bounds[0] + pad * 2;
  const h = bounds[3] - bounds[1] + pad * 2;
  const c = createCanvas(w, h);
  const x = c.getContext('2d')!;
  x.translate(pad - bounds[0], pad - bounds[1]);
  draw(x);
  return { c, ax: pad - bounds[0], ay: pad - bounds[1], w, h };
}

export function drawSprite(
  ctx: CanvasRenderingContext2D,
  s: SpriteAsset | undefined,
  m: Matrix2D,
  mirror = false,
  alpha?: number,
  extra = 1
) {
  if (!s) return;
  ctx.save();
  if (alpha != null) ctx.globalAlpha = alpha;
  ctx.translate(m.x, m.y);
  ctx.rotate(m.rot || 0);
  const sc = (m.s || 1) * extra;
  ctx.scale(sc * (mirror ? -1 : 1), sc);
  ctx.drawImage(s.c, -s.ax, -s.ay);
  ctx.restore();
}

export function compose(p: Matrix2D, c: Matrix2D): Matrix2D {
  const co = Math.cos(p.rot || 0);
  const si = Math.sin(p.rot || 0);
  const ps = p.s || 1;
  return {
    x: p.x + co * c.x * ps - si * c.y * ps,
    y: p.y + si * c.x * ps + co * c.y * ps,
    rot: (p.rot || 0) + (c.rot || 0),
    s: ps * (c.s || 1),
  };
}

const DOLL_CACHE = new Map<DollBaseId, DollSprites>();

export function clearDollCache() {
  DOLL_CACHE.clear();
}

export function getDollSprites(dollBaseId: DollBaseId = 'classic'): DollSprites {
  const existing = DOLL_CACHE.get(dollBaseId);
  if (existing && existing.head && existing.torso) return existing;
  return buildDoll(dollBaseId);
}

export function buildDoll(dollBaseId: DollBaseId = 'classic'): DollSprites {
  setSeed(20261215);
  const base = DOLL_BASES.find((b) => b.id === dollBaseId) || DOLL_BASES[0];
  const skin = base.skin;
  const blush = base.blush;
  const target: DollSprites = {};

  target.head = makeSprite([-260, -280, 260, 225], (x) => {
    if (base.earKind === 'human') {
      blob(x, ellPts(-166, 26, 27, 33, 16, 0.05), { color: skin, lw: 4, sb: 10, sy: 5 });
      blob(x, ellPts(166, 26, 27, 33, 16, 0.05), { color: skin, lw: 4, sb: 10, sy: 5 });
    }
    const pts: Pt[] = [];
    for (let i = 0; i < 28; i++) {
      const t = (i / 28) * TAU;
      const rx = 160;
      const ry = 176;
      const sy = Math.sin(t);
      const narrow = sy > 0 ? 1 - 0.13 * sy : 1;
      pts.push([
        Math.cos(t) * rx * narrow * (1 + 0.012 * Math.sin(t * 5)),
        sy * ry * (1 + 0.01 * Math.cos(t * 4)),
      ]);
    }
    blob(x, pts, { color: skin, lw: 5.5, sb: 26, sy: 12 });
    fuzzEdge(x, pts, skin, 60);

    drawDollBaseExtras(x, base);

    x.save();
    x.strokeStyle = rgba(shade(skin, -0.22), 0.75);
    x.lineWidth = 4;
    x.lineCap = 'round';
    x.beginPath();
    for (let a = 0; a < TAU * 1.5; a += 0.1) {
      const r = 4 + a * 5.2;
      const px = Math.cos(a) * r;
      const py = -140 + Math.sin(a) * r * 0.5;
      if (a === 0) x.moveTo(px, py);
      else x.lineTo(px, py);
    }
    x.stroke();
    x.setLineDash([5, 7]);
    x.strokeStyle = rgba(shade(skin, 0.4), 0.8);
    x.lineWidth = 2.4;
    x.stroke();
    x.setLineDash([]);
    x.strokeStyle = rgba(shade(skin, -0.18), 0.6);
    x.lineWidth = 3.4;
    x.beginPath();
    x.moveTo(28, -150);
    x.quadraticCurveTo(56, -160, 64, -140);
    x.stroke();
    x.restore();

    [-108, 108].forEach((bx) => {
      const rg = x.createRadialGradient(bx, 64, 2, bx, 64, 42);
      rg.addColorStop(0, rgba(blush, 0.66));
      rg.addColorStop(1, rgba(blush, 0));
      x.fillStyle = rg;
      x.beginPath();
      x.arc(bx, 64, 42, 0, TAU);
      x.fill();
      x.strokeStyle = rgba(shade(blush, -0.15), 0.5);
      x.lineWidth = 2.6;
      x.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        x.beginPath();
        x.moveTo(bx - 16 + i * 10, 56);
        x.lineTo(bx - 11 + i * 10, 70);
        x.stroke();
      }
    });

    if (base.extraKind === 'fox_muzzle') {
      blob(x, ellPts(0, 68, 44, 26, 16), { color: '#FFFBEB', lw: 3, sb: 6, sy: 3 });
      x.fillStyle = '#3F2A1D';
      x.beginPath();
      x.ellipse(0, 48, 12, 8, 0, 0, TAU);
      x.fill();
    } else {
      x.strokeStyle = shade(skin, -0.34);
      x.lineWidth = 4;
      x.lineCap = 'round';
      x.beginPath();
      x.moveTo(-7, 44);
      x.lineTo(0, 52);
      x.lineTo(7, 44);
      x.stroke();
    }
  });

  target.torso = makeSprite([-160, -400, 160, 110], (x) => {
    blob(
      x,
      [
        [-36, -392],
        [36, -392],
        [40, -330],
        [-40, -330],
      ],
      { color: skin, lw: 4, sb: 8, sy: 4 }
    );
    const pts: Pt[] = [
      [-104, -330],
      [-124, -262],
      [-100, -172],
      [-96, -120],
      [-112, -30],
      [-120, 26],
      [-70, 60],
      [0, 68],
      [70, 60],
      [120, 26],
      [112, -30],
      [96, -120],
      [100, -172],
      [124, -262],
      [104, -330],
      [0, -348],
    ];
    blob(x, pts, { color: skin, lw: 5.5, sb: 24, sy: 12 });
    fuzzEdge(x, pts, skin, 44);
    x.strokeStyle = rgba(shade(skin, -0.2), 0.5);
    x.lineWidth = 3;
    x.beginPath();
    x.moveTo(-96, -120);
    x.quadraticCurveTo(0, -104, 96, -120);
    x.stroke();
  });

  target.underwear = makeSprite([-160, -355, 160, 115], (x) => {
    const c = Y.cream;
    const maioPts: Pt[] = [
      [-80, -326],
      [-50, -326],
      [-32, -278],
      [0, -270],
      [32, -278],
      [50, -326],
      [80, -326],
      [96, -264],
      [114, -240],
      [100, -172],
      [96, -120],
      [113, -30],
      [120, 26],
      [100, 62],
      [48, 72],
      [0, 84],
      [-48, 72],
      [-100, 62],
      [-120, 26],
      [-113, -30],
      [-96, -120],
      [-100, -172],
      [-114, -240],
      [-96, -264],
    ];
    const maioPath = blob(x, maioPts, { color: c, lw: 4.5, sb: 14, sy: 7, kind: 'sc' });

    // Subtle vertical crochet rib lines inside the one-piece maiô
    x.save();
    x.clip(maioPath);
    x.strokeStyle = rgba(shade(c, -0.18), 0.35);
    x.lineWidth = 3.5;
    for (let i = -4; i <= 4; i++) {
      x.beginPath();
      x.moveTo(i * 26, -330);
      x.lineTo(i * 24, 90);
      x.stroke();
    }
    // Soft pastel waist sash band
    x.fillStyle = rgba(Y.rose, 0.28);
    x.fillRect(-130, -128, 260, 22);
    x.restore();

    // Gentle picot trim along neckline and leg hems
    picotEdge(
      x,
      [
        [-32, -278],
        [0, -270],
        [32, -278],
      ],
      shade(Y.rose, 0.15),
      14,
      5
    );
    picotEdge(
      x,
      [
        [-100, 62],
        [-48, 72],
        [0, 84],
        [48, 72],
        [100, 62],
      ],
      shade(c, -0.05),
      18,
      6
    );
    stitchLine(x, -96, -118, 96, -118, shade(Y.rose, 0.1), 4);
    crochetFlower(x, 0, -208, 19, Y.beige, Y.rose, 5);
    fuzzEdge(x, maioPts, c, 32);
  });

  target.arm = makeSprite([-70, -50, 70, 340], (x) => {
    const pts: Pt[] = [
      [-40, -36],
      [40, -36],
      [37, 80],
      [31, 180],
      [27, 248],
      [-27, 248],
      [-31, 180],
      [-37, 80],
    ];
    blob(x, pts, { color: skin, lw: 5, sb: 16, sy: 8 });
    fuzzEdge(x, pts, skin, 26);
    const hand = ellPts(2, 286, 40, 42, 18, 0.04);
    blob(x, hand, { color: skin, lw: 4.5, sb: 12, sy: 6 });
    x.strokeStyle = rgba(shade(skin, -0.28), 0.75);
    x.lineWidth = 3;
    x.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      x.beginPath();
      x.moveTo(-14 + i * 14, 306);
      x.lineTo(-12 + i * 14, 322);
      x.stroke();
    }
    x.beginPath();
    x.moveTo(-34, 282);
    x.quadraticCurveTo(-46, 296, -36, 308);
    x.stroke();
    x.strokeStyle = rgba(shade(skin, -0.18), 0.55);
    x.lineWidth = 3;
    x.beginPath();
    x.moveTo(-27, 244);
    x.quadraticCurveTo(0, 254, 27, 244);
    x.stroke();
  });

  target.leg = makeSprite([-80, -50, 110, 480], (x) => {
    const pts: Pt[] = [
      [-47, -34],
      [47, -34],
      [43, 120],
      [35, 240],
      [31, 340],
      [38, 398],
      [-38, 398],
      [-35, 340],
      [-41, 240],
      [-49, 120],
    ];
    blob(x, pts, { color: skin, lw: 5, sb: 16, sy: 8 });
    fuzzEdge(x, pts, skin, 30);
    const foot: Pt[] = [
      [-42, 388],
      [30, 388],
      [74, 412],
      [82, 442],
      [58, 462],
      [-34, 462],
      [-50, 430],
    ];
    blob(x, foot, { color: skin, lw: 4.5, sb: 14, sy: 7 });
    x.strokeStyle = rgba(shade(skin, -0.28), 0.7);
    x.lineWidth = 3;
    x.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      x.beginPath();
      x.moveTo(38 + i * 14, 430 + i * 3);
      x.lineTo(44 + i * 14, 450);
      x.stroke();
    }
    x.strokeStyle = rgba(shade(skin, -0.18), 0.5);
    x.lineWidth = 3;
    x.beginPath();
    x.moveTo(-34, 236);
    x.quadraticCurveTo(0, 248, 34, 236);
    x.stroke();
  });

  DOLL_CACHE.set(dollBaseId, target);
  if (dollBaseId === 'classic' || !SPR.head) {
    Object.assign(SPR, target);
  }
  return target;
}

export function drawFaceLocal(
  x: CanvasRenderingContext2D,
  blink: number,
  smile: number,
  happy: number,
  back: boolean,
  expression?: DollExpression
) {
  if (back) {
    x.save();
    x.strokeStyle = rgba(shade(Y.skin, -0.22), 0.6);
    x.lineWidth = 4;
    x.beginPath();
    for (let a = 0; a < TAU * 2.6; a += 0.14) {
      const r = 6 + a * 7;
      const px = Math.cos(a) * r;
      const py = -30 + Math.sin(a) * r * 0.8;
      if (a === 0) x.moveTo(px, py);
      else x.lineTo(px, py);
    }
    x.stroke();
    x.restore();
    return;
  }

  const eyeY = 18;
  const eyeX = 64;
  const expr = expression || 'normal';
  const specialEyesDrawn = drawExpressionMouthAndSpecialEyes(x, expr, blink, smile, happy);

  if (!specialEyesDrawn) {
    [-1, 1].forEach((sgn) => {
      const ex = eyeX * sgn;
      x.save();
      const browLift =
        expr === 'surprised' ? -10 : expr === 'excited' || expr === 'victory' ? -6 : expr === 'shy' ? 4 : 0;
      x.strokeStyle = rgba(Y.brown, 0.55);
      x.lineWidth = 4.4;
      x.lineCap = 'round';
      x.beginPath();
      x.arc(ex, eyeY - 40 + browLift, 30, Math.PI * 1.18, Math.PI * 1.82);
      x.stroke();

      const isWinkEye = (expr === 'wink' || expr === 'cheeky') && sgn === 1;
      if (blink > 0.55 || isWinkEye) {
        x.strokeStyle = Y.ink;
        x.lineWidth = 6.5;
        x.beginPath();
        x.moveTo(ex - 26, eyeY + 2);
        x.quadraticCurveTo(ex, eyeY + (isWinkEye ? -14 : 16), ex + 26, eyeY + 2);
        x.stroke();
      } else {
        const open = 1 - blink;
        const eyeScale = expr === 'surprised' ? 1.16 : expr === 'excited' || expr === 'jumping' ? 1.08 : 1;
        x.save();
        x.translate(ex, eyeY);
        x.scale(eyeScale, Math.max(0.08, open) * eyeScale);
        x.fillStyle = shade(Y.brown, -0.3);
        x.beginPath();
        x.arc(0, 0, 29, 0, TAU);
        x.fill();
        x.strokeStyle = rgba(Y.gold, 0.7);
        x.lineWidth = 2.4;
        x.setLineDash([5, 5]);
        x.beginPath();
        x.arc(0, 0, 26, 0, TAU);
        x.stroke();
        x.setLineDash([]);
        x.fillStyle = '#241610';
        x.beginPath();
        x.arc(0, 0, 22, 0, TAU);
        x.fill();
        x.fillStyle = rgba(Y.petrol, 0.45);
        x.beginPath();
        x.arc(4 * sgn, -4, 11, 0, TAU);
        x.fill();
        x.fillStyle = rgba('#FFFFFF', 0.95);
        x.beginPath();
        x.arc(-8 * sgn, -9, expr === 'excited' ? 10 : 8, 0, TAU);
        x.fill();
        x.fillStyle = rgba('#FFFFFF', 0.65);
        x.beginPath();
        x.arc(7 * sgn, 8, 4.8, 0, TAU);
        x.fill();
        x.restore();
      }

      x.strokeStyle = Y.ink;
      x.lineWidth = 3.4;
      x.lineCap = 'round';
      const angles = [-1.22, -0.8, -0.36];
      for (let i = 0; i < 3; i++) {
        const a = angles[i];
        const bx = ex + Math.cos(a) * 29 * sgn;
        const by = eyeY + Math.sin(a) * 29;
        x.beginPath();
        x.moveTo(bx, by);
        x.lineTo(bx + Math.cos(a) * 12 * sgn, by + Math.sin(a) * 12);
        x.stroke();
      }
      x.restore();
    });
  }

  if (expr === 'cheeky' || expr === 'singing' || expr === 'sleepy') {
    return;
  }

  if (expr === 'surprised') {
    x.save();
    x.fillStyle = shade(Y.red, -0.2);
    x.strokeStyle = shade(Y.red, -0.45);
    x.lineWidth = 4.5;
    x.beginPath();
    x.ellipse(0, 102, 18, 22, 0, 0, TAU);
    x.fill();
    x.stroke();
    x.fillStyle = rgba('#FFF2E8', 0.35);
    x.beginPath();
    x.ellipse(-5, 95, 5, 7, 0, 0, TAU);
    x.fill();
    x.restore();
    return;
  }

  const dip =
    10 +
    smile * 20 +
    happy * 8 +
    (expr === 'excited' || expr === 'victory' || expr === 'jumping' || expr === 'star_eyes' ? 12 : 0) +
    (expr === 'shy' ? -4 : 0);
  x.save();
  x.lineCap = 'round';
  x.strokeStyle = shade(Y.red, -0.18);
  x.lineWidth = 6.5;
  x.beginPath();
  x.moveTo(-26, 90);
  x.quadraticCurveTo(0, 90 + dip, 26, 90);
  x.stroke();
  x.setLineDash([5, 6]);
  x.strokeStyle = rgba(shade(Y.red, 0.4), 0.9);
  x.lineWidth = 3;
  x.beginPath();
  x.moveTo(-26, 90);
  x.quadraticCurveTo(0, 90 + dip, 26, 90);
  x.stroke();
  x.setLineDash([]);
  if (happy > 0.4 || expr === 'excited' || expr === 'happy' || expr === 'victory' || expr === 'love') {
    const hVal = expr === 'excited' || expr === 'victory' ? 1 : Math.max(happy, 0.65);
    x.fillStyle = rgba(shade(Y.red, -0.3), 0.55 * clamp((hVal - 0.4) / 0.6, 0, 1));
    x.beginPath();
    x.moveTo(-20, 92);
    x.quadraticCurveTo(0, 92 + dip * 0.95, 20, 92);
    x.quadraticCurveTo(0, 96, -20, 92);
    x.fill();
  }
  x.restore();
}

interface HorseshoeConfig {
  rx: number;
  ry: number;
  right: Pt[];
  hemR: Pt[];
  a0: number;
  a1: number;
  hemL: Pt[];
  left: Pt[];
}

function hairHorseshoe(cfg: HorseshoeConfig): Pt[] {
  const pts: Pt[] = [];
  const N = 26;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const a = Math.PI + t * Math.PI;
    const rx = cfg.rx + Math.sin(t * 7) * 6;
    const ry = cfg.ry + Math.cos(t * 5) * 6;
    pts.push([Math.cos(a) * rx, Math.sin(a) * ry * 0.95 - 8]);
  }
  cfg.right.forEach((p) => pts.push(p));
  cfg.hemR.forEach((p) => pts.push(p));
  const M = 24;
  for (let i = 0; i <= M; i++) {
    const th = ((cfg.a0 - (i * (cfg.a0 - cfg.a1)) / M) * Math.PI) / 180;
    pts.push([Math.cos(th) * FACE.rx, FACE.cy + Math.sin(th) * FACE.ry]);
  }
  cfg.hemL.forEach((p) => pts.push(p));
  cfg.left.forEach((p) => pts.push(p));
  return pts;
}

function hairStrands(x: CanvasRenderingContext2D, path: Path2D, color: string, amp: number) {
  x.save();
  x.clip(path);
  x.lineCap = 'round';
  for (let k = -5; k <= 5; k++) {
    x.strokeStyle = rgba(shade(color, -0.3), 0.5);
    x.lineWidth = 5;
    x.beginPath();
    for (let y = -230; y < 280; y += 8) {
      const px = k * 44 + Math.sin(y * 0.028 + k) * amp;
      if (y === -230) x.moveTo(px, y);
      else x.lineTo(px, y);
    }
    x.stroke();
    x.strokeStyle = rgba(shade(color, 0.42), 0.5);
    x.lineWidth = 2.6;
    x.setLineDash([8, 9]);
    x.beginPath();
    for (let y = -230; y < 280; y += 8) {
      const px = k * 44 + Math.sin(y * 0.028 + k) * amp - 4;
      if (y === -230) x.moveTo(px, y);
      else x.lineTo(px, y);
    }
    x.stroke();
    x.setLineDash([]);
  }
  x.restore();
}

export const PIECES: Record<string, CrochetPiece> = {};

function def(
  id: string,
  cat: CrochetPiece['cat'],
  name: string,
  sub: string,
  color: string,
  mounts: CrochetPiece['mounts']
) {
  PIECES[id] = {
    id,
    cat,
    name,
    sub,
    color,
    mounts,
    slot: cat === 'acc' ? id.replace('acc_', '') : undefined,
    spr: {},
  };
}

def('hair_waves', 'hair', 'Ondas de mel', 'LONGO ONDULADO', Y.honey, [
  { key: 'back', part: 'head', layer: 1 },
  { key: 'front', part: 'head', layer: 5 },
]);
def('hair_bun', 'hair', 'Coque com laço', 'CURTO + LAÇO', Y.gold, [
  { key: 'back', part: 'head', layer: 1 },
  { key: 'front', part: 'head', layer: 5 },
]);
def('top_sweater', 'top', 'Suéter creme', 'FLORES EM RELEVO', Y.cream, [
  { key: 'body', part: 'root', layer: 4 },
  { key: 'sleeve', part: 'armL', layer: 4, mirror: true },
  { key: 'sleeve', part: 'armR', layer: 4 },
]);
def('top_cardigan', 'top', 'Casaco terracota', 'BOTÕES DE MADEIRA', Y.terra, [
  { key: 'body', part: 'root', layer: 4 },
  { key: 'sleeve', part: 'armL', layer: 4, mirror: true },
  { key: 'sleeve', part: 'armR', layer: 4 },
]);
def('top_blouse', 'top', 'Blusa rosa antigo', 'MANGAS BUFANTES', Y.rose, [
  { key: 'body', part: 'root', layer: 4 },
  { key: 'sleeve', part: 'armL', layer: 4, mirror: true },
  { key: 'sleeve', part: 'armR', layer: 4 },
]);
def('top_vest', 'top', 'Colete oliva', 'PONTOS ALTOS', Y.olive, [
  { key: 'body', part: 'root', layer: 4 },
]);
def('bot_skirt', 'bottom', 'Saia terracota', 'PONTOS ABERTOS', Y.terra, [
  { key: 'main', part: 'root', layer: 3 },
]);
def('bot_pants', 'bottom', 'Pantalona bege', 'CINTURA ALTA', Y.beige, [
  { key: 'main', part: 'root', layer: 3 },
  { key: 'leg', part: 'legL', layer: 3, mirror: true },
  { key: 'leg', part: 'legR', layer: 3 },
]);
def('bot_shorts', 'bottom', 'Shorts mostarda', 'COM FLORES', Y.mustard, [
  { key: 'main', part: 'root', layer: 3 },
]);
def('bot_tiered', 'bottom', 'Saia em camadas', 'FLORES + POMPONS', Y.rose, [
  { key: 'main', part: 'root', layer: 3 },
]);
def('shoe_bootie', 'shoes', 'Botinhas creme', 'LAÇO + POMPOM', Y.cream, [
  { key: 'main', part: 'leg', layer: 2 },
]);
def('shoe_boot', 'shoes', 'Botas marrom', 'LÃ + BOTÕES', Y.brown, [
  { key: 'main', part: 'leg', layer: 2 },
]);
def('shoe_flat', 'shoes', 'Sapatilhas rosa', 'FLOR NO PÉ', Y.rose, [
  { key: 'main', part: 'leg', layer: 2 },
]);
def('shoe_petrol', 'shoes', 'Botas petróleo', 'PONTOS ALTOS', Y.petrol, [
  { key: 'main', part: 'leg', layer: 2 },
]);
def('acc_hat', 'acc', 'Chapéu de crochê', 'POMPONS + FLOR', Y.mustard, [
  { key: 'main', part: 'head', layer: 6, order: 7 },
]);
def('acc_necklace', 'acc', 'Colar de botões', 'CONTAS DE MADEIRA', Y.wood, [
  { key: 'main', part: 'root', layer: 6, order: 2 },
]);
def('acc_gloves', 'acc', 'Luvas de renda', 'PUNHO DE RENDA', Y.cream, [
  { key: 'main', part: 'armL', layer: 6, order: 4, mirror: true },
  { key: 'main', part: 'armR', layer: 6, order: 4 },
]);
def('acc_bag', 'acc', 'Bolsa de crochê', 'ALÇA DE CORRENTE', Y.petrol, [
  { key: 'main', part: 'root', layer: 6, order: 3 },
]);
def('acc_shawl', 'acc', 'Xale de renda', 'RENDA ARTESANAL', Y.beige, [
  { key: 'main', part: 'root', layer: 6, order: 1 },
]);
def('acc_glasses', 'acc', 'Óculos finos', 'ARMAÇÃO DOURADA', Y.gold, [
  { key: 'main', part: 'head', layer: 6, order: 5 },
]);
def('acc_flower', 'acc', 'Flor de crochê', 'NO CABELO', Y.rose, [
  { key: 'main', part: 'head', layer: 6, order: 6 },
]);

const buildExtraSprites = registerExtraWardrobe(
  PIECES,
  makeSprite,
  hairHorseshoe,
  hairStrands
);

export const PIECES_HAIR = Object.keys(PIECES).filter((k) => PIECES[k].cat === 'hair');
export const PIECES_TOP = Object.keys(PIECES).filter((k) => PIECES[k].cat === 'top');
export const PIECES_BOTTOM = Object.keys(PIECES).filter((k) => PIECES[k].cat === 'bottom');
export const PIECES_SHOES = Object.keys(PIECES).filter((k) => PIECES[k].cat === 'shoes');
export const PIECES_ACC = Object.keys(PIECES).filter((k) => PIECES[k].cat === 'acc');

const THUMB_CACHE = new Map<string, string>();

export function buildPieces() {
  setSeed(778812);
  THUMB_CACHE.clear();

  PIECES.hair_waves.spr.back = makeSprite([-260, -260, 260, 300], (x) => {
    const c = Y.honey;
    const pts = hairHorseshoe({
      rx: 210,
      ry: 216,
      right: [
        [224, 70],
        [238, 150],
        [216, 208],
      ],
      hemR: [
        [198, 250],
        [174, 216],
        [150, 252],
        [126, 214],
        [110, 196],
      ],
      a0: 55,
      a1: -235,
      hemL: [
        [-110, 196],
        [-126, 214],
        [-150, 252],
        [-174, 216],
        [-198, 250],
      ],
      left: [
        [-216, 208],
        [-238, 150],
        [-224, 70],
      ],
    });
    const p = blob(x, pts, { color: c, lw: 5, sb: 24, sy: 12 });
    hairStrands(x, p, c, 17);
    x.save();
    x.clip(p);
    const lg = x.createLinearGradient(-140, -210, 120, 180);
    lg.addColorStop(0, rgba('#F0C078', 0.3));
    lg.addColorStop(0.5, rgba('#F0C078', 0));
    x.fillStyle = lg;
    x.fillRect(-260, -260, 520, 560);
    x.restore();
    fuzzEdge(x, pts, c, 86);
    picotEdge(
      x,
      [
        [198, 250],
        [174, 216],
        [150, 252],
        [126, 214],
      ],
      shade(c, 0.05),
      26,
      7
    );
    picotEdge(
      x,
      [
        [-126, 214],
        [-150, 252],
        [-174, 216],
        [-198, 250],
      ],
      shade(c, 0.05),
      26,
      7
    );
  });

  PIECES.hair_waves.spr.front = makeSprite([-260, -260, 260, 300], (x) => {
    const c = Y.honey;
    const fringe: Pt[] = [
      [-182, -88],
      [-158, -156],
      [-90, -200],
      [10, -214],
      [110, -192],
      [172, -138],
      [176, -86],
      [138, -116],
      [84, -98],
      [30, -118],
      [-30, -98],
      [-96, -120],
      [-150, -92],
    ];
    blob(x, fringe, { color: c, lw: 5, sb: 16, sy: 8 });
    x.save();
    x.clip(smoothPath(fringe, true));
    x.strokeStyle = rgba(shade(c, -0.28), 0.45);
    x.lineWidth = 4;
    x.lineCap = 'round';
    for (let i = -4; i <= 4; i++) {
      x.beginPath();
      x.moveTo(i * 38, -215);
      x.quadraticCurveTo(i * 44, -154, i * 36, -92);
      x.stroke();
    }
    x.strokeStyle = rgba(shade(c, 0.45), 0.45);
    x.lineWidth = 2.2;
    x.setLineDash([7, 8]);
    for (let i = -4; i <= 4; i++) {
      x.beginPath();
      x.moveTo(i * 38 - 4, -215);
      x.quadraticCurveTo(i * 44 - 4, -154, i * 36 - 4, -92);
      x.stroke();
    }
    x.setLineDash([]);
    x.restore();
    fuzzEdge(x, fringe, c, 38);

    const lockL: Pt[] = [
      [-200, -56],
      [-158, -30],
      [-170, 80],
      [-196, 180],
      [-152, 244],
      [-126, 182],
      [-140, 70],
      [-160, -36],
    ];
    const lockR: Pt[] = lockL.map((q) => [-q[0], q[1]]);
    blob(x, lockL, { color: shade(c, 0.07), lw: 4.5, sb: 14, sy: 7 });
    blob(x, lockR, { color: shade(c, 0.07), lw: 4.5, sb: 14, sy: 7 });
    fuzzEdge(x, lockL, c, 24);
    fuzzEdge(x, lockR, c, 24);

    x.save();
    x.strokeStyle = Y.rose;
    x.lineWidth = 17;
    x.lineCap = 'round';
    x.beginPath();
    x.arc(0, -16, 178, Math.PI * 1.16, Math.PI * 1.84);
    x.stroke();
    x.strokeStyle = rgba(shade(Y.rose, 0.45), 0.9);
    x.lineWidth = 6;
    x.setLineDash([9, 9]);
    x.beginPath();
    x.arc(0, -16, 178, Math.PI * 1.16, Math.PI * 1.84);
    x.stroke();
    x.setLineDash([]);
    x.restore();
    crochetFlower(x, 130, -146, 34, Y.cream, Y.mustard, 6);
  });

  PIECES.hair_bun.spr.back = makeSprite([-250, -340, 250, 220], (x) => {
    const c = Y.gold;
    const pts = hairHorseshoe({
      rx: 198,
      ry: 208,
      right: [
        [208, 50],
        [200, 112],
      ],
      hemR: [
        [182, 152],
        [158, 120],
        [132, 152],
        [112, 132],
      ],
      a0: 48,
      a1: -228,
      hemL: [
        [-112, 132],
        [-132, 152],
        [-158, 120],
        [-182, 152],
      ],
      left: [
        [-200, 112],
        [-208, 50],
      ],
    });
    const p = blob(x, pts, { color: c, lw: 5, sb: 22, sy: 11 });
    hairStrands(x, p, c, 12);
    fuzzEdge(x, pts, c, 62);
    picotEdge(
      x,
      [
        [182, 152],
        [158, 120],
        [132, 152],
      ],
      shade(c, 0.06),
      24,
      7
    );
    picotEdge(
      x,
      [
        [-132, 152],
        [-158, 120],
        [-182, 152],
      ],
      shade(c, 0.06),
      24,
      7
    );

    const bun = ellPts(0, -238, 86, 80, 22, 0.05);
    blob(x, bun, { color: shade(c, 0.05), lw: 5, sb: 20, sy: 10 });
    x.save();
    x.strokeStyle = rgba(shade(c, -0.3), 0.6);
    x.lineWidth = 4.5;
    x.beginPath();
    for (let a = 0; a < TAU * 3; a += 0.12) {
      const r = 6 + a * 8;
      const px = Math.cos(a) * r;
      const py = -238 + Math.sin(a) * r * 0.92;
      if (a === 0) x.moveTo(px, py);
      else x.lineTo(px, py);
    }
    x.stroke();
    x.setLineDash([6, 8]);
    x.strokeStyle = rgba(shade(c, 0.45), 0.8);
    x.lineWidth = 2.4;
    x.stroke();
    x.setLineDash([]);
    x.restore();
    fuzzEdge(x, bun, c, 30);
  });

  PIECES.hair_bun.spr.front = makeSprite([-250, -360, 250, 220], (x) => {
    const c = Y.gold;
    const fringe: Pt[] = [
      [-178, -92],
      [-150, -156],
      [-70, -200],
      [40, -206],
      [130, -176],
      [174, -122],
      [170, -88],
      [126, -114],
      [70, -98],
      [10, -118],
      [-56, -98],
      [-118, -120],
      [-154, -90],
    ];
    blob(x, fringe, { color: c, lw: 5, sb: 16, sy: 8 });
    x.save();
    x.clip(smoothPath(fringe, true));
    x.strokeStyle = rgba(shade(c, -0.28), 0.45);
    x.lineWidth = 4;
    x.lineCap = 'round';
    for (let i = -4; i <= 4; i++) {
      x.beginPath();
      x.moveTo(i * 36 - 30, -212);
      x.quadraticCurveTo(i * 42 - 10, -154, i * 34, -88);
      x.stroke();
    }
    x.restore();
    fuzzEdge(x, fringe, c, 36);

    const bow = Y.red;
    blob(
      x,
      [
        [-30, -268],
        [-136, -326],
        [-162, -256],
        [-124, -212],
        [-34, -238],
      ],
      { color: bow, lw: 4.5, sb: 14, sy: 7 }
    );
    blob(
      x,
      [
        [-14, -268],
        [70, -328],
        [106, -262],
        [70, -212],
        [-16, -238],
      ],
      { color: shade(bow, 0.06), lw: 4.5, sb: 14, sy: 7 }
    );
    blob(
      x,
      [
        [-52, -242],
        [-96, -166],
        [-58, -156],
        [-30, -212],
      ],
      { color: shade(bow, -0.08), lw: 4, sb: 10, sy: 5 }
    );
    blob(
      x,
      [
        [-12, -242],
        [36, -172],
        [2, -156],
        [-16, -212],
      ],
      { color: shade(bow, -0.08), lw: 4, sb: 10, sy: 5 }
    );
    blob(x, ellPts(-24, -250, 26, 24, 16, 0.05), {
      color: shade(bow, 0.14),
      lw: 4,
      sb: 10,
      sy: 5,
    });
    x.save();
    x.strokeStyle = rgba(Y.cream, 0.75);
    x.lineWidth = 2.6;
    x.setLineDash([6, 7]);
    x.beginPath();
    x.moveTo(-128, -300);
    x.quadraticCurveTo(-80, -262, -40, -248);
    x.stroke();
    x.beginPath();
    x.moveTo(88, -304);
    x.quadraticCurveTo(48, -266, 4, -250);
    x.stroke();
    x.setLineDash([]);
    x.restore();
    woodButton(x, -154, -124, 15, Y.wood);
    woodButton(x, 150, -112, 13, Y.wood);
    x.save();
    x.strokeStyle = rgba(Y.cream, 0.8);
    x.lineWidth = 3;
    x.setLineDash([7, 7]);
    x.beginPath();
    x.moveTo(-172, -92);
    x.quadraticCurveTo(0, -64, 172, -92);
    x.stroke();
    x.setLineDash([]);
    x.restore();
  });

  PIECES.top_sweater.spr.body = makeSprite([-200, -390, 200, 110], (x) => {
    const c = Y.cream;
    const pts: Pt[] = [
      [-118, -336],
      [-140, -262],
      [-118, -170],
      [-116, -90],
      [-132, 10],
      [-128, 52],
      [0, 72],
      [128, 52],
      [132, 10],
      [116, -90],
      [118, -170],
      [140, -262],
      [118, -336],
      [0, -306],
    ];
    const p = blob(x, pts, { color: c, lw: 5.5, sb: 22, sy: 11 });
    x.save();
    x.clip(p);
    x.strokeStyle = rgba(shade(c, -0.2), 0.45);
    x.lineWidth = 4;
    for (let i = -5; i <= 5; i++) {
      x.beginPath();
      x.moveTo(i * 26, -340);
      x.lineTo(i * 26, 80);
      x.stroke();
    }
    x.restore();
    x.save();
    x.strokeStyle = shade(c, -0.14);
    x.lineWidth = 20;
    x.lineCap = 'round';
    x.beginPath();
    x.arc(0, -330, 74, Math.PI * 0.08, Math.PI * 0.92);
    x.stroke();
    x.strokeStyle = rgba(shade(c, 0.5), 0.85);
    x.lineWidth = 7;
    x.setLineDash([9, 9]);
    x.beginPath();
    x.arc(0, -330, 74, Math.PI * 0.08, Math.PI * 0.92);
    x.stroke();
    x.setLineDash([]);
    x.restore();
    crochetFlower(x, -56, -224, 32, Y.beige, Y.mustard, 6);
    crochetFlower(x, 52, -166, 26, Y.rose, Y.cream, 5);
    crochetFlower(x, -16, -96, 30, Y.beige, Y.terra, 6);
    x.save();
    x.strokeStyle = shade(c, -0.2);
    x.lineWidth = 5;
    x.lineCap = 'round';
    for (let i = -5; i <= 5; i++) {
      x.beginPath();
      x.moveTo(i * 24, 26);
      x.lineTo(i * 24, 62);
      x.stroke();
    }
    x.restore();
    picotEdge(
      x,
      [
        [-128, 52],
        [0, 72],
        [128, 52],
      ],
      shade(c, -0.04),
      26,
      8
    );
    fuzzEdge(x, pts, c, 50);
    x.save();
    x.globalAlpha = 0.9;
    blob(
      x,
      [
        [-140, -250],
        [-186, -244],
        [-186, -196],
        [-136, -200],
      ],
      { color: Y.beige, lw: 3, sb: 6, sy: 3, tex: 0.4 }
    );
    blob(
      x,
      [
        [140, -250],
        [186, -244],
        [186, -196],
        [136, -200],
      ],
      { color: Y.beige, lw: 3, sb: 6, sy: 3, tex: 0.4 }
    );
    x.restore();
  });

  PIECES.top_sweater.spr.sleeve = makeSprite([-70, -60, 70, 300], (x) => {
    const c = Y.cream;
    const pts: Pt[] = [
      [-48, -42],
      [48, -42],
      [44, 80],
      [38, 180],
      [34, 246],
      [-34, 246],
      [-38, 180],
      [-44, 80],
    ];
    blob(x, pts, { color: c, lw: 5, sb: 14, sy: 7 });
    x.save();
    x.strokeStyle = shade(c, -0.2);
    x.lineWidth = 4.6;
    x.lineCap = 'round';
    for (let i = -1; i <= 1; i++) {
      x.beginPath();
      x.moveTo(i * 20, 206);
      x.lineTo(i * 20, 244);
      x.stroke();
    }
    x.restore();
    picotEdge(
      x,
      [
        [-34, 246],
        [34, 246],
      ],
      shade(c, -0.04),
      20,
      7
    );
    fuzzEdge(x, pts, c, 26);
  });

  PIECES.top_cardigan.spr.body = makeSprite([-210, -390, 210, 120], (x) => {
    const c = Y.terra;
    const pts: Pt[] = [
      [-122, -338],
      [-146, -262],
      [-124, -170],
      [-122, -90],
      [-138, 14],
      [-134, 58],
      [0, 80],
      [134, 58],
      [138, 14],
      [122, -90],
      [124, -170],
      [146, -262],
      [122, -338],
      [0, -300],
    ];
    const p = blob(x, pts, { color: c, lw: 5.5, sb: 22, sy: 11 });
    x.save();
    x.clip(p);
    x.strokeStyle = rgba(shade(c, -0.3), 0.4);
    x.lineWidth = 4;
    for (let i = -5; i <= 5; i++) {
      x.beginPath();
      x.moveTo(i * 27, -340);
      x.lineTo(i * 27, 84);
      x.stroke();
    }
    x.restore();
    x.save();
    x.strokeStyle = shade(c, -0.4);
    x.lineWidth = 7;
    x.beginPath();
    x.moveTo(0, -306);
    x.lineTo(0, 76);
    x.stroke();
    x.strokeStyle = rgba(shade(c, 0.4), 0.7);
    x.lineWidth = 3;
    x.setLineDash([8, 8]);
    x.beginPath();
    x.moveTo(-9, -306);
    x.lineTo(-9, 76);
    x.moveTo(9, -306);
    x.lineTo(9, 76);
    x.stroke();
    x.setLineDash([]);
    x.restore();
    x.save();
    x.strokeStyle = shade(c, 0.16);
    x.lineWidth = 24;
    x.lineCap = 'round';
    x.beginPath();
    x.moveTo(-84, -330);
    x.quadraticCurveTo(0, -286, 84, -330);
    x.stroke();
    x.strokeStyle = rgba(shade(c, 0.5), 0.8);
    x.lineWidth = 7;
    x.setLineDash([10, 10]);
    x.beginPath();
    x.moveTo(-84, -330);
    x.quadraticCurveTo(0, -286, 84, -330);
    x.stroke();
    x.setLineDash([]);
    x.restore();
    for (let i = 0; i < 4; i++) woodButton(x, -20, -244 + i * 80, 17, Y.wood);
    for (let i = -3; i <= 3; i++) pompon(x, i * 40, 72, 17, Y.cream);
    fuzzEdge(x, pts, c, 52);
    blob(
      x,
      [
        [-146, -250],
        [-192, -244],
        [-192, -196],
        [-142, -200],
      ],
      { color: Y.beige, lw: 3, sb: 6, sy: 3, tex: 0.4 }
    );
    blob(
      x,
      [
        [146, -250],
        [192, -244],
        [192, -196],
        [142, -200],
      ],
      { color: Y.beige, lw: 3, sb: 6, sy: 3, tex: 0.4 }
    );
  });

  PIECES.top_cardigan.spr.sleeve = makeSprite([-70, -60, 70, 300], (x) => {
    const c = Y.terra;
    const pts: Pt[] = [
      [-50, -42],
      [50, -42],
      [46, 80],
      [40, 180],
      [36, 250],
      [-36, 250],
      [-40, 180],
      [-46, 80],
    ];
    blob(x, pts, { color: c, lw: 5, sb: 14, sy: 7 });
    x.save();
    x.strokeStyle = shade(c, 0.18);
    x.lineWidth = 16;
    x.lineCap = 'round';
    x.beginPath();
    x.moveTo(-36, 236);
    x.lineTo(36, 236);
    x.stroke();
    x.strokeStyle = rgba(shade(c, 0.5), 0.8);
    x.lineWidth = 5;
    x.setLineDash([8, 8]);
    x.beginPath();
    x.moveTo(-36, 232);
    x.lineTo(36, 232);
    x.stroke();
    x.setLineDash([]);
    x.restore();
    pompon(x, 30, 258, 14, Y.cream);
    fuzzEdge(x, pts, c, 26);
  });

  PIECES.top_blouse.spr.body = makeSprite([-190, -390, 190, 110], (x) => {
    const c = Y.rose;
    const pts: Pt[] = [
      [-116, -330],
      [-134, -258],
      [-108, -170],
      [-104, -96],
      [-124, 6],
      [-120, 44],
      [0, 64],
      [120, 44],
      [124, 6],
      [104, -96],
      [108, -170],
      [134, -258],
      [116, -330],
      [0, -292],
    ];
    const p = blob(x, pts, { color: c, lw: 5.5, sb: 20, sy: 10, kind: 'sc' });
    x.save();
    x.clip(p);
    x.strokeStyle = rgba(shade(c, 0.35), 0.4);
    x.lineWidth = 3;
    for (let i = -4; i <= 4; i++) {
      x.beginPath();
      x.moveTo(i * 28, -330);
      x.lineTo(i * 28, 70);
      x.stroke();
    }
    x.restore();
    x.save();
    x.strokeStyle = Y.cream;
    x.lineWidth = 13;
    x.lineCap = 'round';
    x.beginPath();
    x.moveTo(-92, -322);
    x.quadraticCurveTo(0, -250, 92, -322);
    x.stroke();
    x.strokeStyle = rgba(shade(Y.cream, -0.2), 0.8);
    x.lineWidth = 4;
    x.setLineDash([7, 7]);
    x.beginPath();
    x.moveTo(-92, -322);
    x.quadraticCurveTo(0, -250, 92, -322);
    x.stroke();
    x.setLineDash([]);
    x.restore();
    for (let i = -4; i <= 4; i++) pompon(x, i * 26, 52, 10, Y.cream);
    crochetFlower(x, 0, -190, 28, Y.cream, Y.mustard, 6);
    x.save();
    x.strokeStyle = rgba(Y.cream, 0.9);
    x.lineWidth = 4;
    for (let i = -5; i <= 5; i++) {
      x.beginPath();
      x.arc(i * 24, 44, 12, Math.PI, 0);
      x.stroke();
    }
    x.restore();
    fuzzEdge(x, pts, c, 46);
    blob(
      x,
      [
        [-134, -250],
        [-180, -244],
        [-180, -198],
        [-130, -202],
      ],
      { color: Y.cream, lw: 3, sb: 6, sy: 3, tex: 0.4 }
    );
    blob(
      x,
      [
        [134, -250],
        [180, -244],
        [180, -198],
        [130, -202],
      ],
      { color: Y.cream, lw: 3, sb: 6, sy: 3, tex: 0.4 }
    );
  });

  PIECES.top_blouse.spr.sleeve = makeSprite([-100, -80, 100, 180], (x) => {
    const c = Y.rose;
    const puff = ellPts(0, 32, 80, 84, 22, 0.05);
    blob(x, puff, { color: c, lw: 5, sb: 18, sy: 9 });
    x.save();
    x.clip(smoothPath(puff, true));
    x.strokeStyle = rgba(shade(c, -0.28), 0.45);
    x.lineWidth = 4;
    for (let i = -3; i <= 3; i++) {
      x.beginPath();
      x.moveTo(i * 24, -60);
      x.quadraticCurveTo(i * 30, 32, i * 20, 120);
      x.stroke();
    }
    x.restore();
    x.save();
    x.strokeStyle = Y.cream;
    x.lineWidth = 14;
    x.lineCap = 'round';
    x.beginPath();
    x.moveTo(-44, 104);
    x.quadraticCurveTo(0, 120, 44, 104);
    x.stroke();
    x.strokeStyle = rgba(shade(Y.cream, -0.25), 0.8);
    x.lineWidth = 4;
    x.setLineDash([7, 7]);
    x.beginPath();
    x.moveTo(-44, 102);
    x.quadraticCurveTo(0, 118, 44, 102);
    x.stroke();
    x.setLineDash([]);
    x.restore();
    fuzzEdge(x, puff, c, 34);
  });

  PIECES.top_vest.spr.body = makeSprite([-190, -390, 190, 110], (x) => {
    const c = Y.olive;
    const pts: Pt[] = [
      [-108, -334],
      [-128, -256],
      [-112, -170],
      [-110, -88],
      [-126, 10],
      [-122, 50],
      [0, 70],
      [122, 50],
      [126, 10],
      [110, -88],
      [112, -170],
      [128, -256],
      [108, -334],
      [0, -296],
    ];
    blob(x, pts, { color: c, lw: 5.5, sb: 22, sy: 11, kind: 'dc' });
    x.save();
    x.globalCompositeOperation = 'destination-out';
    x.beginPath();
    x.ellipse(-128, -262, 34, 72, 0.18, 0, TAU);
    x.fill();
    x.beginPath();
    x.ellipse(128, -262, 34, 72, -0.18, 0, TAU);
    x.fill();
    x.restore();
    x.save();
    x.strokeStyle = shade(c, -0.3);
    x.lineWidth = 6;
    x.beginPath();
    x.ellipse(-124, -262, 32, 70, 0.18, -Math.PI * 0.5, Math.PI * 0.5);
    x.stroke();
    x.beginPath();
    x.ellipse(124, -262, 32, 70, -0.18, Math.PI * 0.5, Math.PI * 1.5);
    x.stroke();
    x.restore();
    x.save();
    x.strokeStyle = shade(c, -0.38);
    x.lineWidth = 6;
    x.beginPath();
    x.moveTo(0, -300);
    x.lineTo(0, 66);
    x.stroke();
    x.strokeStyle = rgba(shade(c, 0.4), 0.7);
    x.lineWidth = 3;
    x.setLineDash([8, 8]);
    x.beginPath();
    x.moveTo(-8, -300);
    x.lineTo(-8, 66);
    x.moveTo(8, -300);
    x.lineTo(8, 66);
    x.stroke();
    x.setLineDash([]);
    x.restore();
    (
      [
        [-70, -70],
        [70, -70],
      ] as const
    ).forEach((o) => {
      blob(
        x,
        [
          [o[0] - 38, o[1] - 28],
          [o[0] + 38, o[1] - 28],
          [o[0] + 34, o[1] + 34],
          [o[0] - 34, o[1] + 34],
        ],
        { color: shade(c, 0.1), lw: 4, sb: 8, sy: 4, kind: 'dc' }
      );
      woodButton(x, o[0], o[1] - 30, 12, Y.wood);
    });
    x.save();
    x.strokeStyle = shade(c, 0.2);
    x.lineWidth = 15;
    x.lineCap = 'round';
    x.beginPath();
    x.moveTo(-86, -330);
    x.quadraticCurveTo(0, -292, 86, -330);
    x.stroke();
    x.restore();
    woodButton(x, -16, -210, 15, Y.wood);
    woodButton(x, -16, -140, 15, Y.wood);
    fuzzEdge(x, pts, c, 46);
    blob(
      x,
      [
        [-128, -250],
        [-176, -244],
        [-176, -198],
        [-124, -202],
      ],
      { color: Y.beige, lw: 3, sb: 6, sy: 3, tex: 0.4 }
    );
    blob(
      x,
      [
        [128, -250],
        [176, -244],
        [176, -198],
        [124, -202],
      ],
      { color: Y.beige, lw: 3, sb: 6, sy: 3, tex: 0.4 }
    );
  });

  PIECES.bot_skirt.spr.main = makeSprite([-260, -80, 260, 310], (x) => {
    const c = Y.terra;
    const pts: Pt[] = [
      [-116, -34],
      [116, -34],
      [150, 60],
      [196, 180],
      [214, 246],
      [150, 266],
      [74, 250],
      [0, 268],
      [-74, 250],
      [-150, 266],
      [-214, 246],
      [-196, 180],
      [-150, 60],
    ];
    const p = blob(x, pts, { color: c, lw: 5.5, sb: 24, sy: 12, kind: 'lace' });
    x.save();
    x.clip(p);
    x.strokeStyle = rgba(shade(c, -0.3), 0.45);
    x.lineWidth = 5;
    for (let i = -6; i <= 6; i++) {
      x.beginPath();
      x.moveTo(i * 19, -40);
      x.lineTo(i * 36, 270);
      x.stroke();
    }
    x.restore();
    x.save();
    x.strokeStyle = shade(c, -0.18);
    x.lineWidth = 22;
    x.lineCap = 'round';
    x.beginPath();
    x.moveTo(-114, -30);
    x.lineTo(114, -30);
    x.stroke();
    x.strokeStyle = rgba(shade(c, 0.4), 0.8);
    x.lineWidth = 6;
    x.setLineDash([9, 9]);
    x.beginPath();
    x.moveTo(-114, -34);
    x.lineTo(114, -34);
    x.stroke();
    x.setLineDash([]);
    x.restore();
    x.save();
    x.strokeStyle = Y.cream;
    x.lineWidth = 5;
    for (let i = -8; i <= 8; i++) {
      x.beginPath();
      x.arc(i * 26, 252, 14, Math.PI, 0);
      x.stroke();
    }
    x.restore();
    for (let i = -3; i <= 3; i++) pompon(x, i * 60, 268, 12, Y.cream);
    fuzzEdge(x, pts, c, 60);
  });

  PIECES.bot_pants.spr.main = makeSprite([-170, -110, 170, 120], (x) => {
    const c = Y.beige;
    const pts: Pt[] = [
      [-118, -70],
      [118, -70],
      [126, 20],
      [110, 84],
      [0, 100],
      [-110, 84],
      [-126, 20],
    ];
    blob(x, pts, { color: c, lw: 5, sb: 18, sy: 9, kind: 'dc' });
    x.save();
    x.strokeStyle = shade(c, -0.2);
    x.lineWidth = 20;
    x.lineCap = 'round';
    x.beginPath();
    x.moveTo(-116, -64);
    x.lineTo(116, -64);
    x.stroke();
    x.strokeStyle = rgba(shade(c, 0.45), 0.8);
    x.lineWidth = 6;
    x.setLineDash([9, 9]);
    x.beginPath();
    x.moveTo(-116, -68);
    x.lineTo(116, -68);
    x.stroke();
    x.setLineDash([]);
    x.restore();
    woodButton(x, -40, -64, 15, Y.wood);
    woodButton(x, 40, -64, 15, Y.wood);
    fuzzEdge(x, pts, c, 32);
  });

  PIECES.bot_pants.spr.leg = makeSprite([-130, -60, 130, 470], (x) => {
    const c = Y.beige;
    const pts: Pt[] = [
      [-58, -40],
      [58, -40],
      [74, 120],
      [92, 300],
      [104, 424],
      [0, 442],
      [-104, 424],
      [-92, 300],
      [-74, 120],
    ];
    const p = blob(x, pts, { color: c, lw: 5, sb: 18, sy: 9, kind: 'dc' });
    x.save();
    x.clip(p);
    x.strokeStyle = rgba(shade(c, -0.24), 0.4);
    x.lineWidth = 4;
    for (let i = -3; i <= 3; i++) {
      x.beginPath();
      x.moveTo(i * 20, -40);
      x.lineTo(i * 34, 440);
      x.stroke();
    }
    x.restore();
    x.save();
    x.strokeStyle = shade(c, -0.16);
    x.lineWidth = 14;
    x.lineCap = 'round';
    x.beginPath();
    x.moveTo(-100, 414);
    x.quadraticCurveTo(0, 436, 100, 414);
    x.stroke();
    x.restore();
    fuzzEdge(x, pts, c, 40);
  });

  PIECES.bot_shorts.spr.main = makeSprite([-180, -80, 180, 200], (x) => {
    const c = Y.mustard;
    const pts: Pt[] = [
      [-118, -40],
      [118, -40],
      [130, 50],
      [124, 140],
      [36, 150],
      [10, 80],
      [-10, 80],
      [-36, 150],
      [-124, 140],
      [-130, 50],
    ];
    const p = blob(x, pts, { color: c, lw: 5, sb: 18, sy: 9 });
    x.save();
    x.clip(p);
    x.strokeStyle = rgba(shade(c, -0.25), 0.4);
    x.lineWidth = 4;
    for (let i = -4; i <= 4; i++) {
      x.beginPath();
      x.moveTo(i * 28, -40);
      x.lineTo(i * 30, 150);
      x.stroke();
    }
    x.restore();
    x.save();
    x.strokeStyle = shade(c, -0.2);
    x.lineWidth = 20;
    x.lineCap = 'round';
    x.beginPath();
    x.moveTo(-116, -34);
    x.lineTo(116, -34);
    x.stroke();
    x.strokeStyle = rgba(shade(c, 0.45), 0.85);
    x.lineWidth = 6;
    x.setLineDash([9, 9]);
    x.beginPath();
    x.moveTo(-116, -38);
    x.lineTo(116, -38);
    x.stroke();
    x.setLineDash([]);
    x.restore();
    crochetFlower(x, -80, 110, 26, Y.cream, Y.terra, 6);
    crochetFlower(x, 80, 110, 26, Y.cream, Y.terra, 6);
    picotEdge(
      x,
      [
        [-124, 140],
        [-36, 150],
      ],
      shade(c, -0.05),
      22,
      7
    );
    picotEdge(
      x,
      [
        [36, 150],
        [124, 140],
      ],
      shade(c, -0.05),
      22,
      7
    );
    fuzzEdge(x, pts, c, 36);
  });

  PIECES.bot_tiered.spr.main = makeSprite([-270, -80, 270, 340], (x) => {
    const tiers: [string, number, number, number][] = [
      [Y.rose, -30, 120, 120],
      [Y.cream, 80, 190, 178],
      [Y.mustard, 180, 268, 232],
    ];
    tiers.forEach((t, idx) => {
      const [c, y0, y1, rx] = t;
      const pts: Pt[] = [
        [-rx * 0.62, y0],
        [rx * 0.62, y0],
        [rx * 0.86, (y0 + y1) / 2],
        [rx, y1],
      ];
      for (let i = 6; i >= 0; i--) {
        const px = -rx + i * ((rx * 2) / 6);
        pts.push([px, y1 + (i % 2 ? 16 : -4)]);
      }
      pts.push([-rx, (y0 + y1) / 2], [-rx * 0.86, (y0 + y1) / 2]);
      const p = blob(x, pts, { color: c, lw: 5, sb: 18, sy: 9, kind: idx === 1 ? 'lace' : 'sc' });
      x.save();
      x.clip(p);
      x.strokeStyle = rgba(shade(c, -0.25), 0.4);
      x.lineWidth = 4;
      for (let i = -6; i <= 6; i++) {
        x.beginPath();
        x.moveTo(i * 18, y0);
        x.lineTo((i * rx) / 6, y1 + 20);
        x.stroke();
      }
      x.restore();
      fuzzEdge(x, pts, c, 26);
    });
    x.save();
    x.strokeStyle = shade(Y.rose, -0.2);
    x.lineWidth = 22;
    x.lineCap = 'round';
    x.beginPath();
    x.moveTo(-116, -26);
    x.lineTo(116, -26);
    x.stroke();
    x.strokeStyle = rgba(Y.cream, 0.85);
    x.lineWidth = 6;
    x.setLineDash([9, 9]);
    x.beginPath();
    x.moveTo(-116, -30);
    x.lineTo(116, -30);
    x.stroke();
    x.setLineDash([]);
    x.restore();
    crochetFlower(x, -104, 150, 26, Y.cream, Y.terra, 6);
    crochetFlower(x, 110, 220, 24, Y.rose, Y.cream, 5);
    for (let i = -3; i <= 3; i++) pompon(x, i * 70, 286, 14, Y.cream);
  });

  PIECES.shoe_bootie.spr.main = makeSprite([-90, 300, 120, 500], (x) => {
    const c = Y.cream;
    const pts: Pt[] = [
      [-54, 336],
      [54, 336],
      [58, 392],
      [88, 412],
      [94, 446],
      [70, 472],
      [-46, 472],
      [-60, 436],
      [-58, 382],
    ];
    blob(x, pts, { color: c, lw: 5, sb: 16, sy: 8 });
    x.save();
    x.strokeStyle = shade(c, -0.18);
    x.lineWidth = 16;
    x.lineCap = 'round';
    x.beginPath();
    x.moveTo(-54, 344);
    x.lineTo(54, 344);
    x.stroke();
    x.strokeStyle = rgba(shade(c, 0.5), 0.85);
    x.lineWidth = 5;
    x.setLineDash([8, 8]);
    x.beginPath();
    x.moveTo(-54, 340);
    x.lineTo(54, 340);
    x.stroke();
    x.setLineDash([]);
    x.restore();
    blob(
      x,
      [
        [26, 368],
        [-2, 352],
        [-8, 384],
        [24, 392],
      ],
      { color: Y.rose, lw: 3, sb: 6, sy: 3 }
    );
    blob(
      x,
      [
        [34, 368],
        [62, 352],
        [70, 384],
        [38, 392],
      ],
      { color: Y.rose, lw: 3, sb: 6, sy: 3 }
    );
    blob(x, ellPts(30, 376, 10, 10, 12, 0.05), {
      color: shade(Y.rose, 0.2),
      lw: 3,
      sb: 4,
      sy: 2,
    });
    pompon(x, -40, 330, 17, Y.rose);
    x.save();
    x.strokeStyle = shade(c, -0.3);
    x.lineWidth = 5;
    x.beginPath();
    x.moveTo(-56, 452);
    x.lineTo(90, 452);
    x.stroke();
    x.restore();
    fuzzEdge(x, pts, c, 28);
  });

  PIECES.shoe_boot.spr.main = makeSprite([-90, 240, 120, 500], (x) => {
    const c = Y.brown;
    const pts: Pt[] = [
      [-58, 262],
      [58, 262],
      [60, 340],
      [62, 392],
      [90, 412],
      [96, 446],
      [70, 472],
      [-48, 472],
      [-62, 436],
      [-60, 340],
    ];
    blob(x, pts, { color: c, lw: 5, sb: 18, sy: 9, kind: 'dc' });
    x.save();
    x.strokeStyle = Y.beige;
    x.lineWidth = 22;
    x.lineCap = 'round';
    x.beginPath();
    x.moveTo(-58, 272);
    x.lineTo(58, 272);
    x.stroke();
    x.strokeStyle = rgba(shade(Y.beige, -0.25), 0.7);
    x.lineWidth = 6;
    x.setLineDash([9, 9]);
    x.beginPath();
    x.moveTo(-58, 268);
    x.lineTo(58, 268);
    x.stroke();
    x.setLineDash([]);
    x.restore();
    for (let i = 0; i < 3; i++) woodButton(x, 44, 300 + i * 40, 13, Y.wood);
    x.save();
    x.strokeStyle = shade(c, -0.4);
    x.lineWidth = 7;
    x.beginPath();
    x.moveTo(-58, 452);
    x.lineTo(92, 452);
    x.stroke();
    x.restore();
    fuzzEdge(x, pts, c, 34);
  });

  PIECES.shoe_flat.spr.main = makeSprite([-90, 370, 120, 500], (x) => {
    const c = Y.rose;
    const pts: Pt[] = [
      [-48, 404],
      [26, 398],
      [76, 414],
      [88, 442],
      [62, 470],
      [-44, 470],
      [-56, 436],
    ];
    blob(x, pts, { color: c, lw: 5, sb: 14, sy: 7 });
    x.save();
    x.strokeStyle = shade(c, -0.2);
    x.lineWidth = 9;
    x.lineCap = 'round';
    x.beginPath();
    x.moveTo(-46, 412);
    x.quadraticCurveTo(6, 392, 58, 412);
    x.stroke();
    x.restore();
    crochetFlower(x, 44, 428, 25, Y.cream, Y.mustard, 6);
    x.save();
    x.strokeStyle = shade(c, -0.35);
    x.lineWidth = 6;
    x.beginPath();
    x.moveTo(-52, 456);
    x.lineTo(84, 456);
    x.stroke();
    x.restore();
    fuzzEdge(x, pts, c, 22);
  });

  PIECES.shoe_petrol.spr.main = makeSprite([-90, 260, 120, 500], (x) => {
    const c = Y.petrol;
    const pts: Pt[] = [
      [-56, 290],
      [56, 290],
      [58, 350],
      [60, 392],
      [88, 412],
      [94, 446],
      [70, 472],
      [-46, 472],
      [-60, 436],
      [-58, 350],
    ];
    blob(x, pts, { color: c, lw: 5, sb: 18, sy: 9, kind: 'dc' });
    x.save();
    x.strokeStyle = shade(c, 0.28);
    x.lineWidth = 18;
    x.lineCap = 'round';
    x.beginPath();
    x.moveTo(-56, 300);
    x.lineTo(56, 300);
    x.stroke();
    x.strokeStyle = rgba(Y.gold, 0.85);
    x.lineWidth = 5;
    x.setLineDash([8, 8]);
    x.beginPath();
    x.moveTo(-56, 296);
    x.lineTo(56, 296);
    x.stroke();
    x.setLineDash([]);
    x.restore();
    x.save();
    x.strokeStyle = rgba(Y.gold, 0.7);
    x.lineWidth = 4;
    for (let i = 0; i < 3; i++) {
      x.beginPath();
      x.moveTo(-50, 340 + i * 36);
      x.lineTo(54, 336 + i * 36);
      x.stroke();
    }
    x.restore();
    x.save();
    x.strokeStyle = shade(c, -0.45);
    x.lineWidth = 7;
    x.beginPath();
    x.moveTo(-56, 452);
    x.lineTo(90, 452);
    x.stroke();
    x.restore();
    fuzzEdge(x, pts, c, 30);
  });

  PIECES.acc_hat.spr.main = makeSprite([-260, -340, 260, -40], (x) => {
    const c = Y.mustard;
    const brim = ellPts(0, -142, 224, 54, 30, 0.03);
    blob(x, brim, { color: shade(c, -0.06), lw: 5, sb: 20, sy: 10, kind: 'sc' });
    const crown: Pt[] = [];
    for (let i = 0; i <= 20; i++) {
      const t = i / 20;
      const a = Math.PI + t * Math.PI;
      crown.push([Math.cos(a) * 152, -152 + Math.sin(a) * 126]);
    }
    crown.push([152, -146], [-152, -146]);
    blob(x, crown, { color: c, lw: 5, sb: 18, sy: 9 });
    x.save();
    x.strokeStyle = rgba(shade(c, -0.3), 0.5);
    x.lineWidth = 4;
    for (let i = -4; i <= 4; i++) {
      x.beginPath();
      x.moveTo(i * 34, -148);
      x.quadraticCurveTo(i * 30, -224, i * 18, -276);
      x.stroke();
    }
    x.restore();
    x.save();
    x.strokeStyle = Y.terra;
    x.lineWidth = 22;
    x.lineCap = 'round';
    x.beginPath();
    x.moveTo(-150, -166);
    x.quadraticCurveTo(0, -134, 150, -166);
    x.stroke();
    x.strokeStyle = rgba(shade(Y.terra, 0.4), 0.8);
    x.lineWidth = 6;
    x.setLineDash([9, 9]);
    x.beginPath();
    x.moveTo(-150, -170);
    x.quadraticCurveTo(0, -138, 150, -170);
    x.stroke();
    x.setLineDash([]);
    x.restore();
    pompon(x, 0, -296, 30, Y.cream);
    pompon(x, -196, -130, 18, Y.rose);
    pompon(x, 196, -130, 18, Y.olive);
    crochetFlower(x, 116, -182, 34, Y.cream, Y.terra, 6);
    fuzzEdge(x, brim, c, 50);
  });

  PIECES.acc_necklace.spr.main = makeSprite([-140, -390, 140, -230], (x) => {
    x.save();
    x.strokeStyle = shade(Y.brown, 0.1);
    x.lineWidth = 5;
    x.beginPath();
    x.moveTo(-84, -336);
    x.quadraticCurveTo(0, -244, 84, -336);
    x.stroke();
    x.restore();
    const n = 7;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const px = lerp(-84, 84, t);
      const py = (1 - t) * (1 - t) * -336 + 2 * (1 - t) * t * -244 + t * t * -336;
      woodButton(x, px, py, i === 3 ? 19 : 14, i % 2 ? Y.wood : Y.beige);
    }
  });

  PIECES.acc_gloves.spr.main = makeSprite([-70, 220, 70, 350], (x) => {
    const c = Y.cream;
    const pts: Pt[] = [
      [-36, 238],
      [36, 238],
      [42, 272],
      [40, 312],
      [24, 330],
      [-24, 330],
      [-40, 312],
      [-42, 272],
    ];
    blob(x, pts, { color: c, lw: 4.5, sb: 12, sy: 6, kind: 'lace' });
    x.save();
    x.strokeStyle = Y.rose;
    x.lineWidth = 12;
    x.lineCap = 'round';
    x.beginPath();
    x.moveTo(-38, 244);
    x.lineTo(38, 244);
    x.stroke();
    x.strokeStyle = rgba(Y.cream, 0.9);
    x.lineWidth = 4;
    x.setLineDash([6, 6]);
    x.beginPath();
    x.moveTo(-38, 240);
    x.lineTo(38, 240);
    x.stroke();
    x.setLineDash([]);
    x.restore();
    x.save();
    x.strokeStyle = rgba(shade(c, -0.3), 0.6);
    x.lineWidth = 2.6;
    for (let i = 0; i < 3; i++) {
      x.beginPath();
      x.moveTo(-12 + i * 13, 300);
      x.lineTo(-10 + i * 13, 322);
      x.stroke();
    }
    x.restore();
    fuzzEdge(x, pts, c, 18);
  });

  PIECES.acc_bag.spr.main = makeSprite([-160, -360, 290, 220], (x) => {
    const c = Y.petrol;
    x.save();
    x.strokeStyle = shade(Y.gold, -0.05);
    x.lineWidth = 9;
    x.lineCap = 'round';
    x.beginPath();
    x.moveTo(-92, -320);
    x.quadraticCurveTo(60, -140, 168, 26);
    x.stroke();
    x.strokeStyle = rgba(Y.cream, 0.75);
    x.lineWidth = 3.4;
    x.setLineDash([10, 10]);
    x.beginPath();
    x.moveTo(-92, -320);
    x.quadraticCurveTo(60, -140, 168, 26);
    x.stroke();
    x.setLineDash([]);
    x.restore();
    const body: Pt[] = [
      [-84, 20],
      [84, 20],
      [96, 150],
      [0, 176],
      [-96, 150],
    ];
    x.save();
    x.translate(176, 40);
    blob(x, body, { color: c, lw: 5, sb: 20, sy: 10, kind: 'sc' });
    blob(
      x,
      [
        [-88, 16],
        [88, 16],
        [80, 74],
        [0, 92],
        [-80, 74],
      ],
      { color: shade(c, 0.16), lw: 4, sb: 10, sy: 5 }
    );
    woodButton(x, 0, 80, 17, Y.wood);
    x.save();
    x.strokeStyle = rgba(Y.gold, 0.8);
    x.lineWidth = 4;
    for (let i = -3; i <= 3; i++) {
      x.beginPath();
      x.moveTo(i * 24, 96);
      x.lineTo(i * 26, 150);
      x.stroke();
    }
    x.restore();
    pompon(x, -72, 168, 15, Y.mustard);
    pompon(x, 72, 168, 15, Y.rose);
    fuzzEdge(x, body, c, 30);
    x.restore();
  });

  PIECES.acc_shawl.spr.main = makeSprite([-250, -380, 250, 60], (x) => {
    const c = Y.beige;
    const pts: Pt[] = [
      [-196, -330],
      [-90, -306],
      [0, -292],
      [90, -306],
      [196, -330],
      [168, -190],
      [110, -70],
      [0, 10],
      [-110, -70],
      [-168, -190],
    ];
    const p = blob(x, pts, { color: c, lw: 5, sb: 22, sy: 11, kind: 'lace', tex: 0.85 });
    x.save();
    x.clip(p);
    x.strokeStyle = rgba(shade(c, -0.28), 0.45);
    x.lineWidth = 4;
    for (let i = -6; i <= 6; i++) {
      x.beginPath();
      x.moveTo(i * 30, -340);
      x.lineTo(i * 14, 20);
      x.stroke();
    }
    x.restore();
    x.save();
    x.strokeStyle = shade(c, 0.2);
    x.lineWidth = 16;
    x.lineCap = 'round';
    x.beginPath();
    x.moveTo(-196, -330);
    x.quadraticCurveTo(0, -286, 196, -330);
    x.stroke();
    x.strokeStyle = rgba(Y.cream, 0.9);
    x.lineWidth = 5;
    x.setLineDash([9, 9]);
    x.beginPath();
    x.moveTo(-196, -334);
    x.quadraticCurveTo(0, -290, 196, -334);
    x.stroke();
    x.setLineDash([]);
    x.restore();
    x.save();
    x.strokeStyle = shade(c, -0.1);
    x.lineWidth = 4;
    x.lineCap = 'round';
    for (let i = -5; i <= 5; i++) {
      const px = i * 22;
      const py = 10 - Math.abs(i) * 13;
      x.beginPath();
      x.moveTo(px, py);
      x.lineTo(px + rr(-4, 4), py + 34);
      x.stroke();
    }
    x.restore();
    crochetFlower(x, -120, -232, 26, Y.rose, Y.cream, 5);
    fuzzEdge(x, pts, c, 54);
  });

  PIECES.acc_glasses.spr.main = makeSprite([-180, -70, 180, 110], (x) => {
    x.save();
    x.strokeStyle = Y.gold;
    x.lineWidth = 7;
    x.beginPath();
    x.arc(-64, 18, 46, 0, TAU);
    x.stroke();
    x.beginPath();
    x.arc(64, 18, 46, 0, TAU);
    x.stroke();
    x.lineWidth = 6;
    x.beginPath();
    x.moveTo(-19, 12);
    x.quadraticCurveTo(0, 2, 19, 12);
    x.stroke();
    x.beginPath();
    x.moveTo(-108, 8);
    x.lineTo(-160, -6);
    x.moveTo(108, 8);
    x.lineTo(160, -6);
    x.stroke();
    x.strokeStyle = rgba('#FFFFFF', 0.35);
    x.lineWidth = 10;
    x.beginPath();
    x.arc(-64, 18, 38, Math.PI * 1.1, Math.PI * 1.6);
    x.stroke();
    x.beginPath();
    x.arc(64, 18, 38, Math.PI * 1.1, Math.PI * 1.6);
    x.stroke();
    x.restore();
    crochetFlower(x, -112, -20, 17, Y.rose, Y.cream, 5);
  });

  PIECES.acc_flower.spr.main = makeSprite([-210, -200, -30, -20], (x) => {
    crochetFlower(x, -132, -116, 46, Y.rose, Y.mustard, 7);
    blob(
      x,
      [
        [-180, -74],
        [-146, -62],
        [-162, -34],
        [-194, -48],
      ],
      { color: Y.olive, lw: 3, sb: 6, sy: 3 }
    );
  });

  buildExtraSprites();
}

export function thumbForPiece(id: string): string {
  const cached = THUMB_CACHE.get(id);
  if (cached) return cached;
  const p = PIECES[id];
  if (!p) return '';
  const keys = p.mounts.map((m) => m.key).filter((v, i, a) => a.indexOf(v) === i);
  const sprs = keys.map((k) => p.spr[k]).filter(Boolean);
  if (!sprs.length) return '';
  let x0 = 1e9;
  let y0 = 1e9;
  let x1 = -1e9;
  let y1 = -1e9;
  sprs.forEach((s) => {
    x0 = Math.min(x0, -s.ax);
    y0 = Math.min(y0, -s.ay);
    x1 = Math.max(x1, s.w - s.ax);
    y1 = Math.max(y1, s.h - s.ay);
  });
  const c = createCanvas(120, 120);
  const x = c.getContext('2d')!;
  const k = Math.min(108 / (x1 - x0), 108 / (y1 - y0));
  x.translate(60, 60);
  x.scale(k, k);
  x.translate(-(x0 + x1) / 2, -(y0 + y1) / 2);
  sprs.forEach((s) => x.drawImage(s.c, -s.ax, -s.ay));
  const dataUrl = c.toDataURL();
  THUMB_CACHE.set(id, dataUrl);
  return dataUrl;
}
