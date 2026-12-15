import {
  DollBaseId,
  DollExpression,
  DollLook,
  ExpressionPoseId,
  FormatMode,
  GameModeId,
  Matrix2D,
  OpeningStyleId,
  PaperTypeId,
  PetId,
  PieceMount,
  StudioParams,
} from './types';
import {
  PIECES,
  PIECES_ACC,
  PIECES_BOTTOM,
  PIECES_HAIR,
  PIECES_SHOES,
  PIECES_TOP,
  HEAD_Y,
  NECK_Y,
  compose,
  drawFaceLocal,
  drawSprite,
  getDollSprites,
} from './dollAndWardrobe';
import { DOLL_BASES, PAPER_TYPES, getPaperOverlayTile } from './paperAndDolls';
import { PETS, getPetSprite } from './petsAndWardrobeExtra';
import { OverlaySet, getSceneCanvas } from './scenes';
import {
  Pt,
  TAU,
  Y,
  blob,
  clamp,
  createCanvas,
  crochetFlower,
  easeInOutCubic,
  easeOutBack,
  easeOutCubic,
  lerp,
  pickR,
  pickS,
  pompon,
  rgba,
  rr,
  scissors,
  setSeed,
  shade,
  yarnBall,
} from './textures';

export interface SceneChapter {
  n: string;
  t0: number;
  t1: number;
  w: number;
}

export const SCENES_T: SceneChapter[] = [
  { n: 'Apresentação', t0: 0, t1: 5, w: 0.62 },
  { n: 'Cabelo de crochê', t0: 5, t1: 12, w: 1.0 },
  { n: 'Blusa de crochê', t0: 12, t1: 22, w: 1.05 },
  { n: 'Parte inferior', t0: 22, t1: 32, w: 1.05 },
  { n: 'Calçados', t0: 32, t1: 40, w: 1.05 },
  { n: 'Acessórios', t0: 40, t1: 48, w: 1.1 },
  { n: 'Look perfeito!', t0: 48, t1: 60, w: 1.25 },
];

export const WSUM = SCENES_T.reduce((a, b) => a + b.w, 0);

export function sceneIndexAt(t: number): number {
  for (let i = SCENES_T.length - 1; i >= 0; i--) {
    if (t >= SCENES_T[i].t0) return i;
  }
  return 0;
}

export interface SlotInstance {
  id: string;
  t0: number;
  dur: number;
  from: 'left' | 'right' | 'top' | 'bottom';
  key: string;
  prevP: number;
  silent?: boolean;
}

export interface GhostInstance {
  id: string;
  slot: string;
  t0: number;
  dur: number;
}

export interface Particle {
  t: 'fuzz' | 'pom' | 'heart' | 'flower' | 'star' | 'spark' | 'confetti';
  c: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  gr: number;
  rot: number;
  vr: number;
  s: number;
  life: number;
  max: number;
  drift: number;
}

const PSPR: Record<string, HTMLCanvasElement> = {};
export const PCOLS = [Y.terra, Y.mustard, Y.olive, Y.petrol, Y.rose, Y.cream, Y.gold];

function particleSprite(type: Particle['t'], color: string): HTMLCanvasElement {
  const k = type + color;
  if (PSPR[k]) return PSPR[k];
  const s = 52;
  const c = createCanvas(s, s);
  const x = c.getContext('2d')!;
  x.translate(s / 2, s / 2);
  setSeed(k.length * 977 + color.charCodeAt(1) * 31);
  if (type === 'fuzz') {
    x.strokeStyle = color;
    x.lineWidth = 2.6;
    x.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      x.beginPath();
      x.moveTo(-14 + i * 5, -8 + i * 6);
      x.quadraticCurveTo(2, -16 + i * 7, 15, -2 + i * 6);
      x.stroke();
    }
  } else if (type === 'pom') {
    pompon(x, 0, 0, 20, color);
  } else if (type === 'heart') {
    const hp: Pt[] = [];
    for (let i = 0; i < 24; i++) {
      const t = (i / 24) * TAU;
      hp.push([
        16 * Math.pow(Math.sin(t), 3) * 1.15,
        -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 1.15,
      ]);
    }
    blob(x, hp, { color, lw: 2.6, sb: 6, sy: 3, tex: 0.8 });
  } else if (type === 'flower') {
    crochetFlower(x, 0, 0, 20, color, Y.cream, 5);
  } else if (type === 'star') {
    const sp: Pt[] = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i / 10) * TAU;
      const r = i % 2 ? 9 : 21;
      sp.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    blob(x, sp, { color, lw: 2.6, sb: 6, sy: 3, tex: 0.7 });
  } else {
    const rg = x.createRadialGradient(0, 0, 1, 0, 0, 22);
    rg.addColorStop(0, rgba('#FFFFFF', 0.95));
    rg.addColorStop(0.4, rgba(color, 0.75));
    rg.addColorStop(1, rgba(color, 0));
    x.fillStyle = rg;
    x.beginPath();
    x.arc(0, 0, 22, 0, TAU);
    x.fill();
    x.fillStyle = rgba('#FFF8E6', 0.95);
    x.beginPath();
    x.moveTo(0, -22);
    x.quadraticCurveTo(3, -3, 22, 0);
    x.quadraticCurveTo(3, 3, 0, 22);
    x.quadraticCurveTo(-3, 3, -22, 0);
    x.quadraticCurveTo(-3, -3, 0, -22);
    x.fill();
  }
  PSPR[k] = c;
  return c;
}

export function getStageDimensions(format: FormatMode) {
  return format === '16:9'
    ? { W: 1920, H: 1080, dollX: 960, dollY: 660, dollScale: 0.62, floorY: 962 }
    : { W: 1080, H: 1920, dollX: 540, dollY: 1187, dollScale: 1.03, floorY: 1712 };
}

export interface StageModeContext {
  gameMode: GameModeId;
  altLook?: DollLook;
  battleScoreA?: number;
  battleScoreB?: number;
  challengeColor?: string;
}

export const OPENING_STYLES: Array<{ id: OpeningStyleId; name: string; sub: string }> = [
  { id: 'scissors_unfold', name: 'Tesoura & Dobradura', sub: 'RECORTE CLÁSSICO' },
  { id: 'craft_envelope', name: 'Envelope Surpresa', sub: 'ABA DE CARTA POP-UP' },
  { id: 'gift_ribbon', name: 'Presente com Laço', sub: 'FITAS E CANTOS' },
  { id: 'origami_bloom', name: 'Flor de Origami', sub: 'PÉTALAS DOBRADAS' },
  { id: 'notebook_flip', name: 'Página de Caderno', sub: 'VIRADA POP-UP' },
  { id: 'curtain_cut', name: 'Cortina Kirigami', sub: 'RENDA & TESOURA' },
  { id: 'auto', name: 'Alternar Aberturas', sub: 'UMA DIFERENTE POR CENA' },
];

export interface TimelineRuntime {
  T: number;
  prevT: number;
  playing: boolean;
  auto: boolean;
  cycle: number;
  realElapsed: number;
  scene: number;
  sceneFrom: number;
  mix: number;
  look: DollLook;
  slots: Record<string, SlotInstance>;
  ghosts: GhostInstance[];
  dur: number;
  cycleDur: number;
  totalCycles: number;
  openingStyle: OpeningStyleId;
  particles: Particle[];
}

export const EXTRA_ACC = [
  'gloves',
  'glasses',
  'flower',
  'angel_wings',
  'fairy_wings',
  'lightstick',
  'mic',
  'mermaid_fin',
  'crown',
  'catears',
  'headphones',
  'wand',
  'parasol',
  'bear_pack',
  'guitar',
  'sword',
  'astro_helmet',
  'giant_bow',
  'heart_glasses',
  'star_glasses',
  'hero_cape',
  'witch_hat',
  'straw_hat',
  'hand_fan',
  'camera',
  'star_balloon',
  'unicorn_horn',
];

export function createInitialRuntime(): TimelineRuntime {
  return {
    T: 0,
    prevT: 0,
    playing: true,
    auto: true,
    cycle: 0,
    realElapsed: 0,
    scene: 0,
    sceneFrom: 0,
    mix: 1,
    look: {
      hair: 'hair_waves',
      top: 'top_sweater',
      bottom: 'bot_skirt',
      shoes: 'shoe_bootie',
      acc: ['acc_hat', 'acc_necklace', 'acc_bag', 'acc_shawl'],
      dollBase: 'classic',
      paper: 'crochet',
      pet: 'capybara',
      pose: 'happy',
    },
    slots: {},
    ghosts: [],
    dur: 60,
    cycleDur: 60,
    totalCycles: 1,
    openingStyle: 'scissors_unfold',
    particles: [],
  };
}

export const TIMELINE_EVENTS: Array<{
  slot: string;
  start: number;
  dur: number;
  from: 'left' | 'right' | 'top' | 'bottom';
  get: (look: DollLook) => string | null;
}> = [
  { slot: 'hair', start: 7.0, dur: 2.2, from: 'top', get: (l) => l.hair },
  { slot: 'top', start: 14.0, dur: 2.4, from: 'left', get: (l) => l.top },
  { slot: 'bottom', start: 24.0, dur: 2.4, from: 'right', get: (l) => l.bottom },
  { slot: 'shoeL', start: 33.0, dur: 1.7, from: 'bottom', get: (l) => l.shoes },
  { slot: 'shoeR', start: 36.2, dur: 1.7, from: 'bottom', get: (l) => l.shoes },
  {
    slot: 'hat',
    start: 40.4,
    dur: 1.3,
    from: 'top',
    get: (l) => (l.acc.includes('acc_hat') ? 'acc_hat' : null),
  },
  {
    slot: 'necklace',
    start: 42.2,
    dur: 1.1,
    from: 'right',
    get: (l) => (l.acc.includes('acc_necklace') ? 'acc_necklace' : null),
  },
  {
    slot: 'bag',
    start: 43.9,
    dur: 1.1,
    from: 'left',
    get: (l) => (l.acc.includes('acc_bag') ? 'acc_bag' : null),
  },
  { slot: 'shawl', start: 45.5, dur: 1.3, from: 'right', get: (l) => (l.acc.includes('acc_shawl') ? 'acc_shawl' : null) },
];

export const CONFETTI_COLORS = ['#F43F5E', '#FACC15', '#38BDF8', '#4ADE80', '#A855F7', '#FB923C', '#FFFBEB'];

export function rateAt(S: TimelineRuntime): number {
  const cDur = S.cycleDur || (S.dur <= 60 ? S.dur : 60);
  if (cDur === 60) return 1;
  const lt = S.T % 60;
  const i = sceneIndexAt(lt);
  const sc = SCENES_T[i];
  const span = (cDur * sc.w) / WSUM;
  return (sc.t1 - sc.t0) / span;
}

export function realForT(S: TimelineRuntime, T: number): number {
  const cDur = S.cycleDur || (S.dur <= 60 ? S.dur : 60);
  const cyc = Math.floor(T / 60);
  const lt = T - cyc * 60;
  if (cDur === 60) return cyc * 60 + lt;
  let acc = 0;
  for (let i = 0; i < SCENES_T.length; i++) {
    const sc = SCENES_T[i];
    const span = (cDur * sc.w) / WSUM;
    if (lt >= sc.t1) acc += span;
    else {
      acc += (span * (lt - sc.t0)) / (sc.t1 - sc.t0);
      break;
    }
  }
  return acc + cyc * cDur;
}

export function equipSlot(
  S: TimelineRuntime,
  slot: string,
  id: string,
  t0: number,
  dur = 1.6,
  from: 'left' | 'right' | 'top' | 'bottom' = 'left',
  key = 'manual',
  silent = false
) {
  const old = S.slots[slot];
  if (old && old.id !== id) {
    S.ghosts.push({ id: old.id, slot, t0: S.T, dur: 0.45 });
  }
  S.slots[slot] = {
    id,
    t0,
    dur,
    from,
    key,
    prevP: S.T >= t0 + dur ? 1 : 0,
    silent,
  };
}

export function unequipSlot(S: TimelineRuntime, slot: string) {
  const old = S.slots[slot];
  if (old) {
    S.ghosts.push({ id: old.id, slot, t0: S.T, dur: 0.45 });
    delete S.slots[slot];
  }
}

export function rebuildTo(S: TimelineRuntime, T: number) {
  S.slots = {};
  S.ghosts.length = 0;
  const cyc = Math.floor(T / 60);
  if (!S.auto) {
    const equipImmediate = (slot: string, id: string) => {
      if (id && PIECES[id]) {
        S.slots[slot] = { id, t0: -99, dur: 1, from: 'top', key: 'm', prevP: 1 };
      }
    };
    equipImmediate('hair', S.look.hair);
    equipImmediate('top', S.look.top);
    equipImmediate('bottom', S.look.bottom);
    equipImmediate('shoeL', S.look.shoes);
    equipImmediate('shoeR', S.look.shoes);
    S.look.acc.forEach((accId) => {
      const p = PIECES[accId];
      if (p?.slot) equipImmediate(p.slot, accId);
    });
    S.particles.length = 0;
    return;
  }

  for (const ev of TIMELINE_EVENTS) {
    const t0 = cyc * 60 + ev.start;
    const id = ev.get(S.look);
    if (id && T >= t0) {
      S.slots[ev.slot] = {
        id,
        t0,
        dur: ev.dur,
        from: ev.from,
        key: `${cyc}:${ev.slot}`,
        prevP: clamp((T - t0) / ev.dur, 0, 1),
      };
    }
  }
  S.look.acc.forEach((accId, aIdx) => {
    const p = PIECES[accId];
    const sl = p?.slot || accId.replace('acc_', '');
    if (S.slots[sl]) return;
    const t0 = cyc * 60 + 40.4 + aIdx * 1.4;
    if (T >= t0 && p) {
      S.slots[sl] = {
        id: accId,
        t0,
        dur: 1.2,
        from: aIdx % 2 === 0 ? 'top' : 'right',
        key: `${cyc}:${sl}`,
        prevP: clamp((T - t0) / 1.2, 0, 1),
      };
    }
  });
  S.particles.length = 0;
}

export function createRandomLook(includeExtras = true): DollLook {
  const pool = PIECES_ACC.slice();
  const n = 2 + Math.floor(Math.random() * 3);
  const acc: string[] = [];
  for (let i = 0; i < n && pool.length; i++) {
    acc.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  }
  const bases = DOLL_BASES.map((b) => b.id);
  const papers = PAPER_TYPES.map((p) => p.id);
  const pets = PETS.filter((p) => p.id !== 'none').map((p) => p.id);
  const poses: ExpressionPoseId[] = ['happy', 'excited', 'wink', 'love', 'star_eyes', 'victory', 'dancing', 'waving'];

  return {
    hair: pickR(PIECES_HAIR),
    top: pickR(PIECES_TOP),
    bottom: pickR(PIECES_BOTTOM),
    shoes: pickR(PIECES_SHOES),
    acc,
    dollBase: includeExtras ? pickR(bases) : 'classic',
    paper: includeExtras ? pickR(papers) : 'crochet',
    pet: includeExtras ? pickR(pets) : 'capybara',
    pose: includeExtras ? pickR(poses) : 'happy',
  };
}

export function createThemedRandomLook(opts: {
  paper: PaperTypeId;
  dollBase?: DollBaseId;
  keepDollBase?: boolean;
  pet?: PetId;
  keepPet?: boolean;
}): DollLook {
  const pool = PIECES_ACC.slice();
  const n = 2 + Math.floor(Math.random() * 3);
  const acc: string[] = [];
  for (let i = 0; i < n && pool.length; i++) {
    acc.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  }
  const bases = DOLL_BASES.map((b) => b.id);
  const pets = PETS.filter((p) => p.id !== 'none').map((p) => p.id);
  const poses: ExpressionPoseId[] = ['happy', 'excited', 'wink', 'love', 'star_eyes', 'victory', 'dancing', 'waving'];

  return {
    hair: pickR(PIECES_HAIR),
    top: pickR(PIECES_TOP),
    bottom: pickR(PIECES_BOTTOM),
    shoes: pickR(PIECES_SHOES),
    acc,
    dollBase: opts.keepDollBase && opts.dollBase ? opts.dollBase : pickR(bases),
    paper: opts.paper,
    pet: opts.keepPet && opts.pet ? opts.pet : pickR(pets),
    pose: pickR(poses),
  };
}

export function spawnParticle(
  S: TimelineRuntime,
  type: Particle['t'],
  x: number,
  y: number,
  o: Partial<Particle> = {}
) {
  if (S.particles.length > 340) S.particles.shift();
  S.particles.push({
    t: type,
    c: o.c || Y.cream,
    x,
    y,
    vx: o.vx != null ? o.vx : rr(-40, 40),
    vy: o.vy != null ? o.vy : rr(-70, -20),
    gr: o.gr != null ? o.gr : 26,
    rot: rr(0, TAU),
    vr: rr(-1.6, 1.6),
    s: o.s != null ? o.s : rr(0.5, 1.1),
    life: 0,
    max: o.max != null ? o.max : rr(1.6, 3.2),
    drift: rr(0, TAU),
  });
}

export function burstParticles(
  S: TimelineRuntime,
  fuzzScale: number,
  x: number,
  y: number,
  n: number,
  kind: Particle['t'] = 'fuzz'
) {
  const count = Math.round(n * clamp(fuzzScale, 0, 2));
  for (let i = 0; i < count; i++) {
    const a = Math.random() * TAU;
    const sp = rr(60, 260);
    spawnParticle(S, kind, x + rr(-24, 24), y + rr(-24, 24), {
      c: pickS(PCOLS),
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 60,
      gr: kind === 'fuzz' ? 36 : 90,
      s: rr(0.5, 1.2),
      max: rr(1, 2.2),
    });
  }
  for (let i = 0; i < Math.round(5 * clamp(fuzzScale, 0, 2)); i++) {
    spawnParticle(S, 'spark', x + rr(-50, 50), y + rr(-50, 50), {
      c: Y.gold,
      vx: rr(-30, 30),
      vy: rr(-50, -10),
      gr: 0,
      s: rr(0.5, 1),
      max: rr(0.5, 1.1),
    });
  }
}

export function updateParticles(S: TimelineRuntime, dt: number) {
  for (let i = S.particles.length - 1; i >= 0; i--) {
    const p = S.particles[i];
    p.life += dt;
    if (p.life >= p.max) {
      S.particles.splice(i, 1);
      continue;
    }
    p.vy += p.gr * dt;
    p.vx *= 0.992;
    p.vy *= 0.995;
    p.x += (p.vx + Math.sin(p.life * 2.2 + p.drift) * 16) * dt;
    p.y += p.vy * dt;
    p.rot += p.vr * dt;
  }
}

function drawParticles(S: TimelineRuntime, x: CanvasRenderingContext2D) {
  for (const p of S.particles) {
    const u = p.life / p.max;
    const a = u < 0.15 ? u / 0.15 : u > 0.7 ? (1 - u) / 0.3 : 1;
    if (p.t === 'confetti') {
      x.save();
      x.globalAlpha = clamp(a, 0, 1);
      x.translate(p.x, p.y);
      x.rotate(p.rot);
      const flutter = Math.cos(p.life * 8.5 + p.drift);
      x.scale(p.s, p.s * (Math.abs(flutter) < 0.2 ? 0.2 : flutter));
      x.fillStyle = p.c;
      x.strokeStyle = 'rgba(255,255,255,0.65)';
      x.lineWidth = 1.6;
      if (Math.floor(p.drift * 10) % 3 === 0) {
        x.beginPath();
        x.moveTo(-9, -7);
        x.lineTo(10, 0);
        x.lineTo(-4, 9);
        x.closePath();
        x.fill();
      } else {
        x.fillRect(-10, -6, 20, 12);
        x.strokeRect(-10, -6, 20, 12);
      }
      x.restore();
      continue;
    }
    const spr = particleSprite(p.t, p.c);
    x.save();
    x.globalAlpha = clamp(a, 0, 1) * 0.95;
    x.translate(p.x, p.y);
    x.rotate(p.rot);
    x.scale(p.s, p.s);
    x.drawImage(spr, -26, -26);
    x.restore();
  }
}

export interface PoseState {
  happy: number;
  blink: number;
  smile: number;
  spin: number;
  spinX: number;
  facing: boolean;
  sqx: number;
  sqy: number;
  jump: number;
  root: Matrix2D;
  armL: number;
  armR: number;
  legL: number;
  legR: number;
  tilt: number;
  M: {
    root: Matrix2D;
    head: Matrix2D;
    armL: Matrix2D;
    armR: Matrix2D;
    legL: Matrix2D;
    legR: Matrix2D;
    [key: string]: Matrix2D;
  };
}

export function slotProgress(S: TimelineRuntime, st: SlotInstance): number {
  return clamp((S.T - st.t0) / st.dur, 0, 1);
}

function mountPart(slot: string, mount: PieceMount): string {
  if (mount.part === 'leg') return slot === 'shoeL' ? 'legL' : 'legR';
  return mount.part;
}

export function computePose(
  S: TimelineRuntime,
  format: FormatMode,
  zoom: number
): PoseState {
  const dim = getStageDimensions(format);
  const t = S.T;
  const lt = t % 60;
  let happy = 0;
  let armImp = 0;
  let legImp = 0;
  let nod = 0;

  for (const k in S.slots) {
    const st = S.slots[k];
    const age = t - (st.t0 + st.dur);
    if (age >= 0 && age < 1.5) {
      const e = Math.exp(-3.4 * age) * Math.sin(age * 13);
      happy = Math.max(happy, Math.exp(-2.4 * age));
      if (k === 'top' || k === 'hair' || k === 'hat' || k === 'shawl') armImp = Math.max(armImp, e);
      if (k === 'shoeL' || k === 'shoeR' || k === 'bottom') legImp = Math.max(legImp, e);
      if (k === 'hair' || k === 'hat' || k === 'flower') nod = Math.max(nod, e);
    }
  }

  const poseId = S.look.pose || 'happy';

  let jump = 0;
  let sqx = 1;
  let sqy = 1;
  if (lt >= 56.2 && lt < 57.3) {
    const u = (lt - 56.2) / 1.1;
    jump = -Math.sin(u * Math.PI) * (format === '16:9' ? 50 : 74);
    sqy = 1 + 0.07 * Math.sin(u * Math.PI);
    sqx = 1 - 0.05 * Math.sin(u * Math.PI);
  } else if (lt >= 57.3 && lt < 57.75) {
    const u = (lt - 57.3) / 0.45;
    sqy = 1 - 0.1 * Math.sin(u * Math.PI);
    sqx = 1 + 0.09 * Math.sin(u * Math.PI);
  } else if (poseId === 'jumping') {
    const u = (t * 1.45) % 1;
    jump = -Math.abs(Math.sin(u * Math.PI)) * (format === '16:9' ? 38 : 54);
    sqy = 1 + 0.05 * Math.sin(u * Math.PI);
    sqx = 1 - 0.04 * Math.sin(u * Math.PI);
  }

  let spin = 0;
  if (lt >= 49.6 && lt <= 55.6) spin = easeInOutCubic((lt - 49.6) / 6) * TAU;
  else if (lt > 55.6) spin = TAU;
  else if (poseId === 'spinning') spin = (t * 1.9) % TAU;

  const spinX = Math.cos(spin);
  const facing = spinX >= 0;
  const sx = Math.abs(spinX) < 0.14 ? (spinX < 0 ? -0.14 : 0.14) : spinX;

  const bp = t % 3.7;
  let blink = 0;
  if (bp < 0.15) blink = Math.sin((bp / 0.15) * Math.PI);
  else if (bp > 3.42 && bp < 3.55) blink = Math.sin(((bp - 3.42) / 0.13) * Math.PI);
  if (happy > 0.55) {
    blink = Math.max(blink, Math.sin(clamp((happy - 0.55) / 0.45, 0, 1) * Math.PI) * 0.9);
  }

  const danceBeat = poseId === 'dancing' ? Math.sin(t * 5.2) : 0;
  const sway = Math.sin(t * 0.85) * 0.022 + Math.sin(t * 0.37) * 0.009 + danceBeat * 0.055;
  const bob = Math.sin(t * 1.7) * (format === '16:9' ? 5 : 7) + jump + Math.abs(danceBeat) * 8;
  const tilt =
    Math.sin(t * 0.62 + 1) * 0.05 +
    nod * 0.16 +
    (poseId === 'shy' ? 0.08 : poseId === 'dancing' ? danceBeat * 0.1 : 0);
  const armBase = 0.15 + Math.sin(t * 0.8) * 0.035;

  const root: Matrix2D = {
    x: dim.dollX,
    y: dim.dollY + bob,
    rot: sway,
    s: dim.dollScale * zoom,
  };
  let armL = armBase + armImp * 0.85;
  let armR = -(armBase + armImp * 0.85);
  if (poseId === 'victory' || poseId === 'jumping') {
    armL = 1.05 + Math.sin(t * 3) * 0.08;
    armR = -1.05 - Math.sin(t * 3) * 0.08;
  } else if (poseId === 'waving') {
    armL = 1.15 + Math.sin(t * 6.5) * 0.25;
  } else if (poseId === 'dancing') {
    armL = 0.6 + danceBeat * 0.55;
    armR = -0.6 + danceBeat * 0.55;
  } else if (poseId === 'singing') {
    armL = 0.72;
    armR = -0.25 - Math.sin(t * 4) * 0.1;
  }

  const legL = Math.sin(t * 0.9) * 0.02 + legImp * 0.16 + danceBeat * 0.08;
  const legR = -Math.sin(t * 0.9) * 0.02 - legImp * 0.1 - danceBeat * 0.08;

  const M = {
    root,
    head: compose(compose(root, { x: 0, y: NECK_Y, rot: tilt, s: 1 }), {
      x: 0,
      y: HEAD_Y - NECK_Y,
      rot: 0,
      s: 1,
    }),
    armL: compose(root, { x: -112, y: -300, rot: armL, s: 1 }),
    armR: compose(root, { x: 112, y: -300, rot: armR, s: 1 }),
    legL: compose(root, { x: -62, y: 40, rot: legL, s: 1 }),
    legR: compose(root, { x: 62, y: 40, rot: legR, s: 1 }),
  };

  return {
    happy,
    blink,
    smile: 0.45 + happy * 0.55,
    spin,
    spinX: sx,
    facing,
    sqx,
    sqy,
    jump,
    root,
    armL,
    armR,
    legL,
    legR,
    tilt,
    M,
  };
}

export function partMatrix(S: TimelineRuntime, POSE: PoseState, slot: string): Matrix2D {
  const id = S.slots[slot]?.id;
  const p = id ? PIECES[id] : null;
  if (!p) return POSE.M.root;
  const m = p.mounts[0];
  return POSE.M[mountPart(slot, m)] || POSE.M.root;
}

function drawSceneBg(
  S: TimelineRuntime,
  BG: HTMLCanvasElement[],
  format: FormatMode,
  x: CanvasRenderingContext2D,
  W: number,
  H: number
) {
  const curBg = getSceneCanvas(format, S.scene, BG);
  const prevBg = getSceneCanvas(format, S.sceneFrom, BG);
  if (S.mix >= 1) {
    x.drawImage(curBg, 0, 0);
    return;
  }
  x.drawImage(prevBg, 0, 0);
  const px = W * easeInOutCubic(S.mix);
  x.save();
  x.beginPath();
  x.moveTo(0, 0);
  for (let y = 0; y <= H; y += 36) {
    x.lineTo(px + Math.sin(y * 0.011 + S.mix * 7) * 30, y);
  }
  x.lineTo(0, H);
  x.closePath();
  x.clip();
  x.drawImage(curBg, 0, 0);
  x.restore();
  x.save();
  x.strokeStyle = rgba(Y.cream, 0.9);
  x.lineWidth = 8;
  x.setLineDash([14, 12]);
  x.beginPath();
  for (let y = 0; y <= H; y += 36) {
    const xx = px + Math.sin(y * 0.011 + S.mix * 7) * 30;
    if (y === 0) x.moveTo(xx, y);
    else x.lineTo(xx, y);
  }
  x.stroke();
  x.setLineDash([]);
  x.restore();
  const by = lerp(-200, H + 200, S.mix);
  x.save();
  x.translate(px, by);
  x.rotate(S.mix * 10);
  yarnBall(x, 0, 0, 58, Y.terra);
  x.restore();
}

let PAPER_SCRATCH: HTMLCanvasElement | null = null;
function applyPaperMaterialLayer(
  targetCtx: CanvasRenderingContext2D,
  W: number,
  H: number,
  paperId: PaperTypeId | undefined,
  drawFn: (ctx: CanvasRenderingContext2D) => void
) {
  if (!paperId || paperId === 'crochet') {
    drawFn(targetCtx);
    return;
  }
  if (!PAPER_SCRATCH || PAPER_SCRATCH.width !== W || PAPER_SCRATCH.height !== H) {
    PAPER_SCRATCH = createCanvas(W, H);
  }
  const sx = PAPER_SCRATCH.getContext('2d')!;
  sx.clearRect(0, 0, W, H);
  drawFn(sx);
  const tile = getPaperOverlayTile(paperId);
  if (tile) {
    sx.save();
    sx.globalCompositeOperation = 'source-atop';
    sx.fillStyle = sx.createPattern(tile, 'repeat')!;
    sx.fillRect(0, 0, W, H);
    sx.restore();
  }
  targetCtx.drawImage(PAPER_SCRATCH, 0, 0);
}

function drawPetCompanion(
  ctx: CanvasRenderingContext2D,
  petId: PetId | undefined,
  t: number,
  format: FormatMode,
  cx: number,
  floorY: number
) {
  if (!petId || petId === 'none') return;
  const spr = getPetSprite(petId);
  if (!spr) return;
  const isWide = format === '16:9';
  const hop = Math.abs(Math.sin(t * 3.1)) * (isWide ? 14 : 18);
  const tilt = Math.sin(t * 2.4) * 0.06;
  const px = cx + (isWide ? 245 : 310);
  const py = floorY - (isWide ? 90 : 125) - hop;
  const sc = isWide ? 0.78 : 0.96;

  // Pet floor shadow
  ctx.save();
  ctx.fillStyle = 'rgba(40, 22, 10, 0.25)';
  ctx.beginPath();
  ctx.ellipse(px, floorY - 8, 66 * sc * (1 - hop * 0.006), 16 * sc, 0, 0, TAU);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(tilt);
  ctx.scale(sc, sc);
  ctx.drawImage(spr, -spr.width / 2, -spr.height / 2);
  ctx.restore();
}

function drawDoll(
  S: TimelineRuntime,
  POSE: PoseState,
  x: CanvasRenderingContext2D,
  format: FormatMode,
  P: StudioParams
) {
  const dim = getStageDimensions(format);
  const M = POSE.M;
  const dollSprites = getDollSprites(S.look.dollBase || 'classic');

  x.save();
  const shW = (format === '16:9' ? 165 : 250) * Math.abs(POSE.spinX) * P.zoom;
  const shAlpha = 0.3 * P.shadow;
  const rg = x.createRadialGradient(
    dim.dollX + POSE.spin * 8,
    dim.floorY,
    4,
    dim.dollX + POSE.spin * 8,
    dim.floorY,
    Math.max(50, shW)
  );
  rg.addColorStop(0, rgba('#4A2A16', shAlpha));
  rg.addColorStop(1, rgba('#4A2A16', 0));
  x.fillStyle = rg;
  x.save();
  x.translate(dim.dollX + POSE.spin * 8, dim.floorY);
  x.scale(1, 0.3);
  x.translate(-(dim.dollX + POSE.spin * 8), -dim.floorY);
  x.beginPath();
  x.arc(dim.dollX + POSE.spin * 8, dim.floorY, Math.max(50, shW), 0, TAU);
  x.fill();
  x.restore();
  x.restore();

  const renderBodyAndItems = (targetCtx: CanvasRenderingContext2D) => {
    targetCtx.save();
    const pivotY = format === '16:9' ? 960 : 1700;
    targetCtx.translate(dim.dollX, pivotY);
    targetCtx.scale(POSE.spinX * POSE.sqx, POSE.sqy);
    targetCtx.translate(-dim.dollX, -pivotY);

    const back = !POSE.facing;
    const draws: Array<{
      spr: any;
      m: Matrix2D;
      mirror: boolean;
      layer: number;
      extra: number;
      dy: number;
      alpha: number;
    }> = [];

    for (const slot in S.slots) {
      const st = S.slots[slot];
      const p = PIECES[st.id];
      if (!p) continue;
      if (slotProgress(S, st) < 1) continue;
      const age = S.T - (st.t0 + st.dur);
      const spring = age < 1.2 ? Math.exp(-6 * age) * Math.sin(age * 22) * 0.1 : 0;
      p.mounts.forEach((m) => {
        const part = mountPart(slot, m);
        const base = POSE.M[part] || POSE.M.root;
        draws.push({
          spr: p.spr[m.key],
          m: base,
          mirror: !!m.mirror,
          layer: m.layer + (m.order || 0) * 0.01,
          extra: 1 + spring,
          dy: -spring * 26,
          alpha: 1,
        });
      });
    }

    for (const gh of S.ghosts) {
      const p = PIECES[gh.id];
      if (!p) continue;
      const u = clamp((S.T - gh.t0) / gh.dur, 0, 1);
      p.mounts.forEach((m) => {
        const part = mountPart(gh.slot, m);
        draws.push({
          spr: p.spr[m.key],
          m: POSE.M[part] || POSE.M.root,
          mirror: !!m.mirror,
          layer: m.layer + (m.order || 0) * 0.01,
          extra: 1 - u * 0.35,
          dy: -u * 40,
          alpha: 1 - u,
        });
      });
    }

    draws.sort((a, b) => a.layer - b.layer);
    const behindDraws = draws.filter((d) => d.layer <= 1.5);
    const frontDraws = draws.filter((d) => d.layer > 1.5);

    const drawItem = (d: (typeof draws)[number]) => {
      if (!d.spr) return;
      const mm: Matrix2D = { x: d.m.x, y: d.m.y + d.dy * (d.m.s || 1), rot: d.m.rot, s: d.m.s };
      drawSprite(targetCtx, d.spr, mm, d.mirror, d.alpha, d.extra);
    };

    if (!back) {
      behindDraws.forEach(drawItem);
    }

    drawSprite(targetCtx, dollSprites.leg, M.legL, true);
    drawSprite(targetCtx, dollSprites.leg, M.legR, false);
    drawSprite(targetCtx, dollSprites.torso, M.root, false);
    drawSprite(targetCtx, dollSprites.underwear, M.root, false);
    drawSprite(targetCtx, dollSprites.arm, M.armL, true);
    drawSprite(targetCtx, dollSprites.arm, M.armR, false);
    drawSprite(targetCtx, dollSprites.head, M.head, back);

    targetCtx.save();
    targetCtx.translate(M.head.x, M.head.y);
    targetCtx.rotate(M.head.rot);
    targetCtx.scale(M.head.s, M.head.s);
    drawFaceLocal(targetCtx, POSE.blink, POSE.smile, POSE.happy, back, S.look.pose || 'happy');
    targetCtx.restore();

    if (!back) {
      frontDraws.forEach(drawItem);
    } else {
      frontDraws.filter((d) => d.layer < 4.5).forEach(drawItem);
      behindDraws.forEach(drawItem);
    }

    // Flying items
    for (const slot in S.slots) {
      const st = S.slots[slot];
      const p = PIECES[st.id];
      if (!p) continue;
      const prog = slotProgress(S, st);
      if (prog <= 0 || prog >= 1) continue;
      p.mounts.forEach((mi, idx) => {
        const spr = p.spr[mi.key];
        if (!spr) return;
        const part = mountPart(slot, mi);
        const tgt = POSE.M[part] || POSE.M.root;
        const delay = idx * 0.06;
        const pp = clamp((prog - delay) / (1 - delay), 0, 1);
        const ee = easeInOutCubic(pp);
        let sx0: number;
        let sy0: number;
        let rot0: number;
        if (st.from === 'left') {
          sx0 = -340;
          sy0 = tgt.y - 80;
          rot0 = -0.55;
        } else if (st.from === 'right') {
          sx0 = dim.W + 340;
          sy0 = tgt.y - 80;
          rot0 = 0.55;
        } else if (st.from === 'top') {
          sx0 = tgt.x + 140;
          sy0 = -420;
          rot0 = 0.4;
        } else {
          sx0 = tgt.x - 120;
          sy0 = dim.H + 420;
          rot0 = -0.35;
        }
        const arc = Math.sin(ee * Math.PI) * (st.from === 'bottom' ? -70 : -110);
        const fx = lerp(sx0, tgt.x, ee);
        const fy = lerp(sy0, tgt.y, ee) + arc;
        const frot = lerp(rot0, tgt.rot, ee);
        const fs = lerp(0.62, tgt.s, easeOutBack(clamp(pp * 1.05, 0, 1)));

        if (pp < 0.92) {
          targetCtx.save();
          targetCtx.globalAlpha = (1 - pp) * 0.85;
          targetCtx.strokeStyle = shade(p.color, 0.1);
          targetCtx.lineWidth = 5;
          targetCtx.lineCap = 'round';
          targetCtx.setLineDash([14, 10]);
          targetCtx.beginPath();
          targetCtx.moveTo(sx0, sy0);
          targetCtx.quadraticCurveTo((sx0 + fx) / 2, (sy0 + fy) / 2 - 140, fx, fy);
          targetCtx.stroke();
          targetCtx.setLineDash([]);
          targetCtx.translate(sx0, sy0);
          targetCtx.rotate(S.T * 2.4);
          yarnBall(targetCtx, 0, 0, 48, p.color);
          targetCtx.restore();
        }

        targetCtx.save();
        targetCtx.translate(fx, fy);
        targetCtx.rotate(frot);
        const un = clamp(pp / 0.62, 0, 1);
        targetCtx.scale(fs * (mi.mirror ? -1 : 1), fs);
        if (un < 1) {
          const hh = spr.h * easeOutCubic(un);
          targetCtx.beginPath();
          targetCtx.moveTo(-spr.ax - 6, -spr.ay - 6);
          targetCtx.lineTo(spr.w - spr.ax + 6, -spr.ay - 6);
          for (let px = spr.w - spr.ax + 6; px >= -spr.ax - 6; px -= 22) {
            targetCtx.lineTo(px, -spr.ay + hh + Math.sin(px * 0.05 + S.T * 9) * 10);
          }
          targetCtx.closePath();
          targetCtx.clip();
        }
        targetCtx.drawImage(spr.c, -spr.ax, -spr.ay);
        targetCtx.restore();
      });
    }

    targetCtx.restore();
  };

  applyPaperMaterialLayer(x, dim.W, dim.H, S.look.paper, renderBodyAndItems);
  drawPetCompanion(x, S.look.pet, S.T, format, dim.dollX, dim.floorY);
}

function drawHairChoice(
  S: TimelineRuntime,
  x: CanvasRenderingContext2D,
  lt: number,
  format: FormatMode
) {
  if (lt < 5.1 || lt > 7.4) return;
  const isWide = format === '16:9';
  const u = clamp((lt - 5.1) / 0.5, 0, 1) * clamp((7.4 - lt) / 0.4, 0, 1);
  const cards = isWide
    ? [
        { id: 'hair_waves', x: 520, y: 490, label: 'Ondas de mel' },
        { id: 'hair_bun', x: 1400, y: 490, label: 'Coque + laço' },
      ]
    : [
        { id: 'hair_waves', x: 216, y: 706, label: 'Ondas de mel' },
        { id: 'hair_bun', x: 864, y: 706, label: 'Coque + laço' },
      ];

  cards.forEach((c, i) => {
    const chosen = S.look.hair === c.id;
    const pop = easeOutBack(clamp((lt - 5.1 - i * 0.14) / 0.55, 0, 1));
    x.save();
    x.globalAlpha = clamp(u, 0, 1);
    x.translate(c.x, c.y + Math.sin(S.T * 2 + i) * 8);
    x.rotate(i ? 0.05 : -0.05);
    x.scale(pop, pop);
    x.fillStyle = rgba('#F9EFDC', 0.96);
    x.beginPath();
    x.roundRect(-128, -152, 256, 304, 18);
    x.fill();
    x.strokeStyle = chosen ? Y.terra : rgba(Y.brown, 0.5);
    x.lineWidth = chosen ? 7 : 3;
    x.setLineDash([11, 9]);
    x.beginPath();
    x.roundRect(-117, -141, 234, 282, 12);
    x.stroke();
    x.setLineDash([]);
    const p = PIECES[c.id];
    const s = p.spr.front;
    const s2 = p.spr.back;
    const k = 0.4;
    x.save();
    x.translate(0, -14);
    x.scale(k, k);
    if (s2) x.drawImage(s2.c, -s2.ax, -s2.ay);
    if (s) x.drawImage(s.c, -s.ax, -s.ay);
    x.restore();
    x.fillStyle = Y.brown;
    x.font = '700 38px Caveat, cursive';
    x.textAlign = 'center';
    x.fillText(c.label, 0, 126);
    if (chosen) {
      x.fillStyle = Y.terra;
      x.beginPath();
      x.arc(96, -118, 25, 0, TAU);
      x.fill();
      x.strokeStyle = '#FFF3E2';
      x.lineWidth = 6;
      x.lineCap = 'round';
      x.beginPath();
      x.moveTo(85, -118);
      x.lineTo(93, -108);
      x.lineTo(110, -130);
      x.stroke();
    }
    x.restore();
  });
}

function drawBanner(
  S: TimelineRuntime,
  x: CanvasRenderingContext2D,
  lt: number,
  format: FormatMode,
  W: number
) {
  if (lt < 48.3) return;
  const isWide = format === '16:9';
  const u = clamp((lt - 48.3) / 0.8, 0, 1);
  const pop = easeOutBack(u);
  const bob = Math.sin(S.T * 1.6) * 6;
  x.save();
  x.globalAlpha = clamp(u * 1.4, 0, 1);
  x.translate(isWide ? 1420 : W / 2, (isWide ? 210 : 272) + bob);
  x.scale(pop * (isWide ? 0.78 : 1), pop * (isWide ? 0.78 : 1));
  x.rotate(Math.sin(S.T * 0.9) * 0.012);
  x.strokeStyle = rgba(Y.brown, 0.7);
  x.lineWidth = 4;
  x.beginPath();
  x.moveTo(-420, -70);
  x.lineTo(-330, -120);
  x.moveTo(420, -70);
  x.lineTo(330, -120);
  x.stroke();
  const w = 880;
  const h = 170;
  const pts: Pt[] = [
    [-w / 2, -h / 2],
    [w / 2, -h / 2],
    [w / 2 + 26, 0],
    [w / 2, h / 2],
    [0, h / 2 + 16],
    [-w / 2, h / 2],
    [-w / 2 - 26, 0],
  ];
  blob(x, pts, { color: Y.terra, lw: 6, sb: 26, sy: 12 });
  x.save();
  x.strokeStyle = rgba(Y.cream, 0.9);
  x.lineWidth = 4;
  x.setLineDash([12, 10]);
  x.beginPath();
  x.roundRect(-w / 2 + 18, -h / 2 + 16, w - 36, h - 32, 12);
  x.stroke();
  x.setLineDash([]);
  x.restore();
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.font = '700 74px Fredoka, cursive';
  x.lineWidth = 12;
  x.strokeStyle = rgba('#6B2F16', 0.55);
  x.strokeText('The Perfect Crochet!', 0, -8);
  x.fillStyle = '#FFF6E4';
  x.fillText('The Perfect Crochet!', 0, -8);
  x.font = '700 40px Caveat, cursive';
  x.fillStyle = rgba('#FFE7C6', 0.95);
  x.fillText('look perfeito em crochê  ✿  feito à mão', 0, 54);
  pompon(x, -w / 2 - 20, 0, 24, Y.mustard);
  pompon(x, w / 2 + 20, 0, 24, Y.olive);
  x.restore();
}

function drawCaption(
  x: CanvasRenderingContext2D,
  lt: number,
  format: FormatMode,
  W: number,
  H: number
) {
  const isWide = format === '16:9';
  const i = sceneIndexAt(lt);
  const sc = SCENES_T[i];
  x.save();
  x.translate(isWide ? 74 : 96, isWide ? H - 108 : H - 136);
  x.rotate(-0.02);
  const boxW = isWide ? 410 : 470;
  const boxH = isWide ? 78 : 96;
  x.fillStyle = rgba('#F9EFDC', 0.95);
  x.beginPath();
  x.roundRect(0, -boxH / 2, boxW, boxH, 14);
  x.fill();
  x.strokeStyle = rgba(Y.brown, 0.45);
  x.lineWidth = 3;
  x.setLineDash([10, 8]);
  x.beginPath();
  x.roundRect(9, -boxH / 2 + 9, boxW - 18, boxH - 18, 10);
  x.stroke();
  x.setLineDash([]);
  x.fillStyle = Y.terra;
  x.beginPath();
  x.arc(42, 0, isWide ? 22 : 26, 0, TAU);
  x.fill();
  x.fillStyle = '#FFF3E2';
  x.font = isWide ? '700 24px Fredoka, cursive' : '700 28px Fredoka, cursive';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(String(i + 1), 42, 1);
  x.fillStyle = Y.brown;
  x.font = isWide ? '700 36px Caveat, cursive' : '700 42px Caveat, cursive';
  x.textAlign = 'left';
  x.fillText(sc.n, 78, 1);
  x.restore();

  const y = isWide ? H - 46 : H - 64;
  const x0 = isWide ? 74 : 110;
  const x1 = isWide ? W - 74 : W - 110;
  x.save();
  x.strokeStyle = rgba(Y.brown, 0.28);
  x.lineWidth = 8;
  x.lineCap = 'round';
  x.beginPath();
  x.moveTo(x0, y);
  x.lineTo(x1, y);
  x.stroke();
  const px = lerp(x0, x1, clamp(lt / 60, 0, 1));
  x.strokeStyle = Y.terra;
  x.lineWidth = 9;
  x.setLineDash([15, 11]);
  x.beginPath();
  x.moveTo(x0, y);
  x.lineTo(px, y);
  x.stroke();
  x.setLineDash([]);
  x.fillStyle = Y.mustard;
  x.strokeStyle = rgba(Y.brown, 0.5);
  x.lineWidth = 3;
  x.beginPath();
  x.arc(px, y, 13, 0, TAU);
  x.fill();
  x.stroke();
  x.restore();
}

export function drawSafeZonesOverlay(
  x: CanvasRenderingContext2D,
  format: FormatMode,
  W: number,
  H: number
) {
  x.save();
  x.font = '700 22px Quicksand, sans-serif';
  if (format === '9:16') {
    // Shorts right column icons + bottom description safe zone
    x.fillStyle = 'rgba(220, 38, 38, 0.14)';
    x.strokeStyle = 'rgba(248, 113, 113, 0.75)';
    x.lineWidth = 3;
    x.setLineDash([12, 8]);
    // Right action stack
    x.fillRect(W - 170, H * 0.48, 150, H * 0.34);
    x.strokeRect(W - 170, H * 0.48, 150, H * 0.34);
    // Bottom caption area
    x.fillRect(20, H - 320, W - 40, 290);
    x.strokeRect(20, H - 320, W - 40, 290);
    x.setLineDash([]);
    x.fillStyle = 'rgba(255, 255, 255, 0.9)';
    x.fillText('Área de ícones Shorts (Curtir/Comentar)', W - 470, H * 0.465);
    x.fillText('Área segura de legenda / título Shorts', 44, H - 335);
  } else {
    // 16:9 YouTube Kids end-screen & bottom scrubber safe guide
    x.fillStyle = 'rgba(59, 130, 246, 0.12)';
    x.strokeStyle = 'rgba(96, 165, 250, 0.75)';
    x.lineWidth = 3;
    x.setLineDash([12, 8]);
    x.strokeRect(80, 56, W - 160, H - 150);
    // Bottom player bar
    x.fillRect(0, H - 90, W, 90);
    // Watermark corner
    x.fillRect(W - 190, H - 210, 150, 100);
    x.strokeRect(W - 190, H - 210, 150, 100);
    x.setLineDash([]);
    x.fillStyle = 'rgba(255, 255, 255, 0.9)';
    x.fillText('Margem Segura YouTube Kids 16:9', 100, 90);
    x.fillText('Marca d’água do canal', W - 260, H - 222);
  }
  x.restore();
}

const OPENING_CYCLE_ORDER: Exclude<OpeningStyleId, 'auto'>[] = [
  'scissors_unfold',
  'craft_envelope',
  'gift_ribbon',
  'origami_bloom',
  'notebook_flip',
  'curtain_cut',
];

function drawPaperCutIntroAndUnfold(
  x: CanvasRenderingContext2D,
  lt: number,
  format: FormatMode,
  W: number,
  H: number,
  style: OpeningStyleId = 'scissors_unfold',
  cycle = 0
) {
  if (lt >= 4.8) return;
  const resolvedStyle: Exclude<OpeningStyleId, 'auto'> =
    style === 'auto'
      ? OPENING_CYCLE_ORDER[cycle % OPENING_CYCLE_ORDER.length]
      : style;

  const dim = getStageDimensions(format);
  const cx = dim.dollX;
  const cy = dim.dollY - (format === '16:9' ? 85 : 135);
  const rx = format === '16:9' ? 195 : 295;
  const ry = format === '16:9' ? 340 : 530;
  const boxW = (rx + 56) * 2;
  const boxH = (ry + 48) * 2;
  const boxX = cx - boxW / 2;
  const boxY = cy - boxH / 2;

  if (resolvedStyle === 'craft_envelope') {
    const pOpen = easeOutCubic(clamp((lt - 2.1) / 2.6, 0, 1));
    const zip = clamp(lt / 2.0, 0, 1);
    const envY = lerp(cy - ry * 0.45, H + boxH * 0.45, Math.max(0, pOpen - 0.35) / 0.65);

    x.save();
    x.translate(cx, envY);
    x.fillStyle = '#F3D8C7';
    x.strokeStyle = '#C4623C';
    x.lineWidth = 6;
    x.shadowColor = 'rgba(35, 18, 8, 0.28)';
    x.shadowBlur = 24;
    x.beginPath();
    x.roundRect(-boxW * 0.56, -ry * 0.55, boxW * 1.12, ry * 1.45, 20);
    x.fill();
    x.stroke();

    // Inner envelope lining pattern
    x.shadowColor = 'transparent';
    x.fillStyle = '#FFE4E6';
    x.beginPath();
    x.moveTo(-boxW * 0.54, -ry * 0.52);
    x.lineTo(0, ry * 0.15);
    x.lineTo(boxW * 0.54, -ry * 0.52);
    x.closePath();
    x.fill();

    // Flipping top triangle flap
    const flapFlip = lerp(1, -0.95, clamp(pOpen * 1.35, 0, 1));
    x.save();
    x.translate(0, -ry * 0.54);
    x.scale(1, flapFlip);
    x.fillStyle = '#E8B89A';
    x.strokeStyle = '#B45309';
    x.lineWidth = 5;
    x.beginPath();
    x.moveTo(-boxW * 0.56, 0);
    x.lineTo(0, ry * 0.68);
    x.lineTo(boxW * 0.56, 0);
    x.closePath();
    x.fill();
    x.stroke();
    // Heart wax sticker seal
    if (pOpen < 0.25) {
      x.fillStyle = '#E11D48';
      x.beginPath();
      x.arc(0, ry * 0.64, format === '16:9' ? 28 : 38, 0, TAU);
      x.fill();
      x.fillStyle = '#FFF1F2';
      x.font = `900 ${format === '16:9' ? 24 : 32}px sans-serif`;
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.fillText('❤', 0, ry * 0.65);
    }
    x.restore();

    // Dashed perforation tear + scissors across envelope seal
    if (lt < 2.2) {
      const tearX = lerp(-boxW * 0.52, boxW * 0.52, zip);
      x.strokeStyle = '#FFFFFF';
      x.lineWidth = 4;
      x.setLineDash([12, 10]);
      x.beginPath();
      x.moveTo(-boxW * 0.52, -ry * 0.54);
      x.lineTo(boxW * 0.52, -ry * 0.54);
      x.stroke();
      x.setLineDash([]);
      scissors(x, tearX, -ry * 0.54, format === '16:9' ? 0.9 : 1.12, Math.sin(lt * 20) * 0.14);
    }
    x.restore();
    return;
  }

  if (resolvedStyle === 'gift_ribbon') {
    const peel = easeOutCubic(clamp((lt - 2.2) / 2.5, 0, 1));
    const snip = clamp(lt / 2.1, 0, 1);

    // Four wrapping paper quadrants peeling outward to corners
    const qW = boxW * 0.52;
    const qH = boxH * 0.52;
    const offsets: Array<[number, number]> = [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ];
    offsets.forEach(([sx, sy], idx) => {
      const dist = peel * (format === '16:9' ? 460 : 620);
      const qAlpha = clamp(1 - peel * 0.95, 0, 1);
      if (qAlpha <= 0.02) return;
      x.save();
      x.globalAlpha = qAlpha;
      x.translate(cx + sx * dist, cy + sy * dist);
      x.rotate(sx * sy * peel * 0.32);
      x.fillStyle = idx % 2 === 0 ? '#FDA4AF' : '#FBCFE8';
      x.strokeStyle = '#FFFFFF';
      x.lineWidth = 4;
      const rx0 = sx < 0 ? -qW : 0;
      const ry0 = sy < 0 ? -qH : 0;
      x.beginPath();
      x.roundRect(rx0, ry0, qW, qH, 12);
      x.fill();
      x.stroke();
      // Polka dots on gift wrap
      x.fillStyle = 'rgba(255,255,255,0.45)';
      for (let d = 0; d < 6; d++) {
        x.beginPath();
        x.arc(rx0 + 45 + (d % 3) * 75, ry0 + 60 + Math.floor(d / 3) * 140, 13, 0, TAU);
        x.fill();
      }
      x.restore();
    });

    // Cross ribbon + center bow fading as scissors snip upward
    if (peel < 0.7) {
      x.save();
      x.globalAlpha = 1 - peel / 0.7;
      x.fillStyle = '#FACC15';
      x.strokeStyle = '#CA8A04';
      x.lineWidth = 3;
      x.fillRect(cx - 22, boxY, 44, boxH);
      x.fillRect(boxX, cy - 22, boxW, 44);
      // Big center bow
      [-1, 1].forEach((sgn) => {
        x.beginPath();
        x.ellipse(cx + sgn * 48, cy - 10, 44, 24, sgn * 0.35, 0, TAU);
        x.fill();
        x.stroke();
      });
      x.beginPath();
      x.arc(cx, cy, 22, 0, TAU);
      x.fill();
      x.stroke();
      if (lt < 2.2) {
        scissors(
          x,
          cx,
          lerp(boxY + boxH - 20, cy + 10, snip),
          format === '16:9' ? 0.92 : 1.15,
          -Math.PI / 2 + Math.sin(lt * 20) * 0.14
        );
      }
      x.restore();
    }
    return;
  }

  if (resolvedStyle === 'origami_bloom') {
    const foldPulse = clamp(lt / 2.0, 0, 1);
    const bloom = easeOutBack(clamp((lt - 2.0) / 2.7, 0, 1));
    const petalCount = 8;
    const cols = ['#F9A8D4', '#FDE047', '#7DD3FC', '#A7F3D0'];
    const pAlpha = clamp(1 - Math.max(0, (lt - 3.9) / 0.85), 0, 1);

    x.save();
    x.globalAlpha = pAlpha;
    for (let i = 0; i < petalCount; i++) {
      const ang = (i / petalCount) * TAU + bloom * 0.25;
      const spread = bloom * (format === '16:9' ? 320 : 450);
      const len = format === '16:9' ? 280 : 410;
      const wid = format === '16:9' ? 115 : 165;
      x.save();
      x.translate(cx + Math.cos(ang) * spread, cy + Math.sin(ang) * spread);
      x.rotate(ang);
      x.scale(lerp(0.82, 1, foldPulse), 1);
      x.fillStyle = cols[i % cols.length];
      x.strokeStyle = '#FFFFFF';
      x.lineWidth = 4;
      x.beginPath();
      x.moveTo(0, 0);
      x.lineTo(len * 0.55, -wid * 0.55);
      x.lineTo(len, 0);
      x.lineTo(len * 0.55, wid * 0.55);
      x.closePath();
      x.fill();
      x.stroke();
      // Origami geometric valley crease line
      x.strokeStyle = 'rgba(0,0,0,0.14)';
      x.lineWidth = 2.5;
      x.beginPath();
      x.moveTo(0, 0);
      x.lineTo(len, 0);
      x.stroke();
      x.restore();
    }
    if (bloom < 0.8) {
      x.fillStyle = '#FB7185';
      x.strokeStyle = '#FFFFFF';
      x.lineWidth = 4;
      x.beginPath();
      x.arc(cx, cy, format === '16:9' ? 34 : 46, 0, TAU);
      x.fill();
      x.stroke();
    }
    x.restore();
    return;
  }

  if (resolvedStyle === 'notebook_flip') {
    const snip = clamp(lt / 2.1, 0, 1);
    const flip = easeInOutCubic(clamp((lt - 2.1) / 2.6, 0, 1));
    const scaleX = Math.max(0, 1 - flip * 1.05);
    if (scaleX <= 0.01) return;

    x.save();
    x.translate(boxX, boxY);
    x.scale(scaleX, 1);
    x.fillStyle = '#FFFDF5';
    x.strokeStyle = '#C4A484';
    x.lineWidth = 5;
    x.shadowColor = 'rgba(30,15,5,0.28)';
    x.shadowBlur = 24;
    x.beginPath();
    x.roundRect(0, 0, boxW, boxH, 16);
    x.fill();
    x.stroke();

    // Lined school notebook rules
    x.shadowColor = 'transparent';
    x.strokeStyle = 'rgba(96, 165, 250, 0.32)';
    x.lineWidth = 2;
    for (let y = 70; y < boxH - 40; y += 38) {
      x.beginPath();
      x.moveTo(48, y);
      x.lineTo(boxW - 24, y);
      x.stroke();
    }
    // Spiral rings on left spine
    x.fillStyle = '#475569';
    for (let y = 48; y < boxH - 32; y += 54) {
      x.beginPath();
      x.arc(16, y, 10, 0, TAU);
      x.fill();
    }
    // Washi tape seal + scissor snip
    x.fillStyle = 'rgba(244, 114, 182, 0.85)';
    x.fillRect(boxW - 60, boxH * 0.42, 82, 46);
    x.fillStyle = '#3B2314';
    x.font = `800 ${format === '16:9' ? 36 : 48}px Fredoka, sans-serif`;
    x.textAlign = 'center';
    x.fillText('SURPRESA! ✿', boxW * 0.52, boxH * 0.46);
    x.restore();

    if (lt < 2.2) {
      scissors(
        x,
        boxX + boxW - 24,
        lerp(boxY + boxH * 0.25, boxY + boxH * 0.6, snip),
        format === '16:9' ? 0.9 : 1.1,
        Math.PI / 2 + Math.sin(lt * 20) * 0.14
      );
    }
    return;
  }

  if (resolvedStyle === 'curtain_cut') {
    const snip = clamp(lt / 2.2, 0, 1);
    const open = easeOutCubic(clamp((lt - 2.2) / 2.5, 0, 1));
    const halfW = (boxW * 0.52) * (1 - open);
    if (halfW > 4) {
      [-1, 1].forEach((side) => {
        x.save();
        x.fillStyle = side < 0 ? '#FDE68A' : '#FCA5A5';
        x.strokeStyle = '#FFFFFF';
        x.lineWidth = 4;
        x.shadowColor = 'rgba(30, 15, 5, 0.24)';
        x.shadowBlur = 18;
        const x0 = side < 0 ? boxX : boxX + boxW - halfW;
        x.beginPath();
        x.roundRect(x0, boxY, halfW, boxH, 14);
        x.fill();
        x.stroke();
        // Cutout scalloped border edge
        x.shadowColor = 'transparent';
        x.fillStyle = '#FFFFFF';
        const innerX = side < 0 ? x0 + halfW - 6 : x0 + 6;
        for (let py = boxY + 26; py < boxY + boxH - 20; py += 42) {
          x.beginPath();
          x.arc(innerX, py, 10, 0, TAU);
          x.fill();
        }
        x.restore();
      });
      if (lt < 2.3) {
        // Dashed seam & animated scissors cutting center line
        x.save();
        x.strokeStyle = '#3B2314';
        x.lineWidth = 4;
        x.setLineDash([12, 10]);
        x.beginPath();
        x.moveTo(cx, boxY + boxH);
        x.lineTo(cx, lerp(boxY + boxH, boxY, snip));
        x.stroke();
        x.setLineDash([]);
        x.restore();
        scissors(
          x,
          cx,
          lerp(boxY + boxH, boxY, snip),
          format === '16:9' ? 0.92 : 1.15,
          -Math.PI / 2 + Math.sin(lt * 22) * 0.14
        );
      }
    }
    return;
  }

  // Default: 'scissors_unfold' — 0s -> 2.6s scissors silhouette cut, 2.6s -> 4.8s craft paper unfold
  if (lt < 2.6) {
    const p = clamp(lt / 2.5, 0, 1);
    const totalPts = 42;
    const contour: Pt[] = [];
    for (let i = 0; i <= totalPts; i++) {
      const a = -Math.PI / 2 + (i / totalPts) * TAU;
      const pinch = Math.abs(Math.sin(a * 2)) * 0.14;
      contour.push([cx + Math.cos(a) * rx * (1 - pinch), cy + Math.sin(a) * ry]);
    }

    x.save();
    x.fillStyle = 'rgba(249, 239, 220, 0.92)';
    x.shadowColor = 'rgba(40, 22, 10, 0.25)';
    x.shadowBlur = 24;
    x.shadowOffsetY = 10;
    x.beginPath();
    x.roundRect(cx - rx - 46, cy - ry - 40, (rx + 46) * 2, (ry + 40) * 2, 18);
    x.fill();
    x.restore();

    x.save();
    x.strokeStyle = rgba(Y.terra, 0.78);
    x.lineWidth = format === '16:9' ? 5 : 7;
    x.setLineDash([14, 12]);
    x.beginPath();
    contour.forEach((pt, idx) => (idx === 0 ? x.moveTo(pt[0], pt[1]) : x.lineTo(pt[0], pt[1])));
    x.stroke();
    x.setLineDash([]);

    const cutCount = Math.max(1, Math.floor(p * totalPts));
    x.strokeStyle = '#3B2314';
    x.lineWidth = format === '16:9' ? 5 : 7;
    x.beginPath();
    for (let i = 0; i <= cutCount; i++) {
      const pt = contour[i];
      if (i === 0) x.moveTo(pt[0], pt[1]);
      else x.lineTo(pt[0], pt[1]);
    }
    x.stroke();
    x.restore();

    const curPt = contour[cutCount];
    const prevPt = contour[Math.max(0, cutCount - 1)];
    const ang = Math.atan2(curPt[1] - prevPt[1], curPt[0] - prevPt[0]) + Math.sin(lt * 22) * 0.12;
    scissors(x, curPt[0], curPt[1], format === '16:9' ? 0.92 : 1.15, ang);
  } else {
    const u = easeOutCubic(clamp((lt - 2.6) / 2.1, 0, 1));
    const halfW = (rx + 56) * (1 - u);
    const panelH = (ry + 48) * 2;
    if (halfW > 4) {
      [-1, 1].forEach((side) => {
        x.save();
        x.fillStyle = side < 0 ? '#F6E7CE' : '#EED9B7';
        x.strokeStyle = '#B88954';
        x.lineWidth = 4;
        x.shadowColor = 'rgba(30, 15, 5, 0.28)';
        x.shadowBlur = 18;
        const x0 = side < 0 ? cx - (rx + 56) : cx + (rx + 56) - halfW;
        x.beginPath();
        x.roundRect(x0, cy - ry - 48, halfW, panelH, 12);
        x.fill();
        x.stroke();
        x.strokeStyle = 'rgba(255,255,255,0.6)';
        x.lineWidth = 3;
        x.beginPath();
        x.moveTo(x0 + halfW * 0.5, cy - ry - 44);
        x.lineTo(x0 + halfW * 0.5, cy + ry + 44);
        x.stroke();
        x.restore();
      });
    }
  }
}

function drawPaperDollGarland(
  x: CanvasRenderingContext2D,
  lt: number,
  format: FormatMode,
  W: number,
  T: number
) {
  // Guirlanda de bonecas de papel conectadas pelas mãos no finale (48s -> 60s)
  if (lt < 48.0) return;
  const isWide = format === '16:9';
  const reveal = easeOutBack(clamp((lt - 48.0) / 0.9, 0, 1));
  const yBase = isWide ? 88 : 138;
  const dropY = lerp(-160, yBase, reveal);
  const count = isWide ? 11 : 7;
  const cols = ['#FDA4AF', '#FDE047', '#7DD3FC', '#86EFAC', '#FDBA74', '#C4B5FD'];

  x.save();
  // Garland twine string
  x.strokeStyle = rgba(Y.brown, 0.72);
  x.lineWidth = 4;
  x.beginPath();
  x.moveTo(0, dropY - 12);
  x.quadraticCurveTo(W / 2, dropY + 52, W, dropY - 12);
  x.stroke();

  for (let i = 0; i < count; i++) {
    const u = (i + 0.5) / count;
    const px = lerp(W * 0.08, W * 0.92, u);
    const arcY = (1 - u) * (1 - u) * (dropY - 12) + 2 * (1 - u) * u * (dropY + 52) + u * u * (dropY - 12);
    const sway = Math.sin(T * 2.6 + i * 0.8) * 0.08;
    const sc = isWide ? 0.62 : 0.78;
    const col = cols[i % cols.length];

    x.save();
    x.translate(px, arcY + 34 * sc);
    x.rotate(sway);
    x.scale(sc, sc);

    // Cutout white paper backing
    x.fillStyle = '#FFFFFF';
    x.shadowColor = 'rgba(20, 10, 5, 0.26)';
    x.shadowBlur = 10;
    x.shadowOffsetY = 4;
    // Head
    x.beginPath();
    x.arc(0, -34, 24, 0, TAU);
    x.fill();
    // Arms holding hands across the chain
    x.beginPath();
    x.roundRect(-62, -12, 124, 18, 9);
    x.fill();
    // Skirt dress
    x.beginPath();
    x.moveTo(-24, -8);
    x.lineTo(24, -8);
    x.lineTo(38, 42);
    x.lineTo(-38, 42);
    x.closePath();
    x.fill();

    // Inner colored paper doll
    x.shadowColor = 'transparent';
    x.fillStyle = col;
    x.strokeStyle = rgba(Y.brown, 0.55);
    x.lineWidth = 2.5;
    x.beginPath();
    x.arc(0, -34, 18, 0, TAU);
    x.fill();
    x.stroke();
    x.beginPath();
    x.roundRect(-55, -8, 110, 12, 6);
    x.fill();
    x.beginPath();
    x.moveTo(-19, -4);
    x.lineTo(19, -4);
    x.lineTo(31, 36);
    x.lineTo(-31, 36);
    x.closePath();
    x.fill();
    x.stroke();

    // Cute tiny smiley face
    x.fillStyle = '#3B2314';
    x.beginPath();
    x.arc(-6, -36, 2.5, 0, TAU);
    x.arc(6, -36, 2.5, 0, TAU);
    x.fill();

    x.restore();
  }
  x.restore();
}

export function renderStageFrame(
  ctx: CanvasRenderingContext2D,
  S: TimelineRuntime,
  format: FormatMode,
  BG: HTMLCanvasElement[],
  OV: OverlaySet,
  P: StudioParams,
  showSafeZones = false,
  modeCtx?: StageModeContext
) {
  const { W, H, dollX, dollY, dollScale, floorY } = getStageDimensions(format);
  const pose = computePose(S, format, P.zoom);
  drawSceneBg(S, BG, format, ctx, W, H);
  const lt = S.T % 60;

  if (modeCtx?.gameMode === 'stage_show') {
    // Stage Show spotlights
    [-1, 1].forEach((sgn) => {
      const sx = sgn < 0 ? W * 0.16 : W * 0.84;
      const sg = ctx.createLinearGradient(sx, 0, dollX, floorY);
      sg.addColorStop(0, sgn < 0 ? 'rgba(244,114,182,0.28)' : 'rgba(56,189,248,0.28)');
      sg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.moveTo(sx - 30, 0);
      ctx.lineTo(sx + 30, 0);
      ctx.lineTo(dollX + sgn * 240, floorY);
      ctx.lineTo(dollX - sgn * 240, floorY);
      ctx.closePath();
      ctx.fill();
    });
  }

  if (modeCtx?.gameMode === 'battle' && modeCtx.altLook) {
    // Split screen Battle of Looks!
    renderStaticDressedDoll(ctx, S.look, {
      cx: W * 0.28,
      cy: dollY,
      scale: dollScale * 0.92 * P.zoom,
      expression: S.look.pose || 'happy',
      outlineWidth: 14,
      armPose: 'wave',
      tilt: -0.04,
      includePet: true,
    });
    renderStaticDressedDoll(ctx, modeCtx.altLook, {
      cx: W * 0.72,
      cy: dollY,
      scale: dollScale * 0.92 * P.zoom,
      expression: modeCtx.altLook.pose || 'wink',
      outlineWidth: 14,
      armPose: 'cheer',
      tilt: 0.04,
      includePet: true,
    });
    // Center VS pill badge
    ctx.save();
    ctx.translate(W * 0.5, H * 0.44);
    ctx.fillStyle = '#E11D48';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(0, 0, format === '16:9' ? 62 : 74, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 ${format === '16:9' ? 48 : 56}px "Titan One", Fredoka, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('VS', 0, 4);
    ctx.restore();
  } else if (modeCtx?.gameMode === 'before_after') {
    // Left paper silhouette / undressed vs Right full dressed doll
    renderStaticDressedDoll(ctx, S.look, {
      cx: W * 0.28,
      cy: dollY,
      scale: dollScale * 0.9 * P.zoom,
      undressed: true,
      expression: 'surprised',
      outlineWidth: 14,
      armPose: 'normal',
      tilt: -0.05,
    });
    renderStaticDressedDoll(ctx, S.look, {
      cx: W * 0.72,
      cy: dollY,
      scale: dollScale * 0.96 * P.zoom,
      expression: S.look.pose || 'excited',
      outlineWidth: 18,
      armPose: 'cheer',
      tilt: 0.04,
      includePet: true,
    });
  } else {
    drawDoll(S, pose, ctx, format, P);
    if (S.auto) {
      drawPaperCutIntroAndUnfold(ctx, lt, format, W, H, S.openingStyle || 'scissors_unfold', S.cycle);
    }
  }

  drawParticles(S, ctx);
  drawHairChoice(S, ctx, lt, format);
  drawBanner(S, ctx, lt, format, W);
  drawPaperDollGarland(ctx, lt, format, W, S.T);
  drawCaption(ctx, lt, format, W, H);

  if (P.glow > 0) {
    const gx = W * (0.3 + 0.06 * Math.sin(S.T * 0.35));
    const gy = H * (0.18 + 0.04 * Math.cos(S.T * 0.27));
    const rg = ctx.createRadialGradient(gx, gy, 20, gx, gy, Math.max(W, H) * 0.55);
    rg.addColorStop(0, rgba('#FFF3D0', 0.16 * P.glow));
    rg.addColorStop(1, rgba('#FFF3D0', 0));
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, W, H);
  }
  if (P.grain > 0 && OV.grain) {
    ctx.save();
    ctx.globalAlpha = clamp(0.5 * P.grain, 0, 1);
    ctx.drawImage(OV.grain, 0, 0);
    ctx.restore();
  }
  if (OV.vig) ctx.drawImage(OV.vig, 0, 0);
  if (P.frame && OV.frame) ctx.drawImage(OV.frame, 0, 0);
  if (showSafeZones) drawSafeZonesOverlay(ctx, format, W, H);
}

/**
 * Renders a completely dressed crochet/paper doll at (cx, cy) with scale and expression
 * into an offscreen or target canvas, optionally with a crisp white sticker cutout border!
 */
export function renderStaticDressedDoll(
  targetCtx: CanvasRenderingContext2D,
  look: DollLook,
  options: {
    cx: number;
    cy: number;
    scale: number;
    expression?: DollExpression;
    undressed?: boolean;
    silhouette?: boolean;
    outlineWidth?: number;
    outlineColor?: string;
    armPose?: 'wave' | 'cheer' | 'normal';
    tilt?: number;
    includePet?: boolean;
  }
) {
  const boxW = 900;
  const boxH = 1400;
  const off = createCanvas(boxW, boxH);
  const ox = off.getContext('2d')!;
  const centerX = boxW / 2;
  const rootY = 920;
  const dollSprites = getDollSprites(look.dollBase || 'classic');

  const armL = options.armPose === 'cheer' ? 0.95 : options.armPose === 'wave' ? 1.15 : 0.18;
  const armR = options.armPose === 'cheer' ? -0.95 : options.armPose === 'wave' ? -0.22 : -0.18;
  const root: Matrix2D = { x: centerX, y: rootY, rot: options.tilt || 0, s: 1 };

  const M: Record<string, Matrix2D> = {
    root,
    head: compose(compose(root, { x: 0, y: NECK_Y, rot: (options.tilt || 0) * 0.5, s: 1 }), {
      x: 0,
      y: HEAD_Y - NECK_Y,
      rot: 0,
      s: 1,
    }),
    armL: compose(root, { x: -112, y: -300, rot: armL, s: 1 }),
    armR: compose(root, { x: 112, y: -300, rot: armR, s: 1 }),
    legL: compose(root, { x: -62, y: 40, rot: 0.03, s: 1 }),
    legR: compose(root, { x: 62, y: 40, rot: -0.03, s: 1 }),
  };

  let behindDraws: Array<{ spr: any; m: Matrix2D; mirror: boolean; layer: number }> = [];
  let frontDraws: Array<{ spr: any; m: Matrix2D; mirror: boolean; layer: number }> = [];

  if (!options.undressed) {
    const pieceIds: Array<{ id: string; slot: string }> = [
      { id: look.hair, slot: 'hair' },
      { id: look.top, slot: 'top' },
      { id: look.bottom, slot: 'bottom' },
      { id: look.shoes, slot: 'shoeL' },
      { id: look.shoes, slot: 'shoeR' },
      ...look.acc.map((id) => ({ id, slot: PIECES[id]?.slot || id })),
    ];

    const draws: Array<{
      spr: any;
      m: Matrix2D;
      mirror: boolean;
      layer: number;
    }> = [];

    pieceIds.forEach(({ id, slot }) => {
      const p = PIECES[id];
      if (!p) return;
      p.mounts.forEach((m) => {
        const part = mountPart(slot, m);
        draws.push({
          spr: p.spr[m.key],
          m: M[part] || M.root,
          mirror: !!m.mirror,
          layer: m.layer + (m.order || 0) * 0.01,
        });
      });
    });

    draws.sort((a, b) => a.layer - b.layer);
    behindDraws = draws.filter((d) => d.layer <= 1.5);
    frontDraws = draws.filter((d) => d.layer > 1.5);
  }

  for (const d of behindDraws) {
    drawSprite(ox, d.spr, d.m, d.mirror, 1, 1);
  }

  drawSprite(ox, dollSprites.leg, M.legL, true);
  drawSprite(ox, dollSprites.leg, M.legR, false);
  drawSprite(ox, dollSprites.torso, M.root, false);
  drawSprite(ox, dollSprites.underwear, M.root, false);
  drawSprite(ox, dollSprites.arm, M.armL, true);
  drawSprite(ox, dollSprites.arm, M.armR, false);
  drawSprite(ox, dollSprites.head, M.head, false);

  ox.save();
  ox.translate(M.head.x, M.head.y);
  ox.rotate(M.head.rot);
  ox.scale(M.head.s, M.head.s);
  drawFaceLocal(ox, 0, 0.75, 0.85, false, options.expression || look.pose || 'happy');
  ox.restore();

  for (const d of frontDraws) {
    drawSprite(ox, d.spr, d.m, d.mirror, 1, 1);
  }

  if (look.paper && look.paper !== 'crochet') {
    const tile = getPaperOverlayTile(look.paper);
    if (tile) {
      ox.save();
      ox.globalCompositeOperation = 'source-atop';
      ox.fillStyle = ox.createPattern(tile, 'repeat')!;
      ox.fillRect(0, 0, boxW, boxH);
      ox.restore();
    }
  }

  if (options.silhouette) {
    ox.save();
    ox.globalCompositeOperation = 'source-atop';
    ox.fillStyle = '#1E1410';
    ox.fillRect(0, 0, boxW, boxH);
    ox.restore();
  }

  targetCtx.save();
  targetCtx.translate(options.cx, options.cy);
  targetCtx.scale(options.scale, options.scale);

  // Sticker cutout outline using multi-angle offset silhouette
  const ow = options.outlineWidth || 0;
  if (ow > 0) {
    const mask = createCanvas(boxW, boxH);
    const mx = mask.getContext('2d')!;
    mx.drawImage(off, 0, 0);
    mx.globalCompositeOperation = 'source-in';
    mx.fillStyle = options.outlineColor || '#FFFFFF';
    mx.fillRect(0, 0, boxW, boxH);

    targetCtx.save();
    targetCtx.shadowColor = 'rgba(20, 10, 5, 0.45)';
    targetCtx.shadowBlur = 22;
    targetCtx.shadowOffsetY = 10;
    const steps = 16;
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * TAU;
      targetCtx.drawImage(
        mask,
        -centerX + Math.cos(a) * ow,
        -rootY + Math.sin(a) * ow
      );
    }
    targetCtx.restore();
  }

  targetCtx.drawImage(off, -centerX, -rootY);

  if (options.includePet && look.pet && look.pet !== 'none' && !options.silhouette) {
    const petSpr = getPetSprite(look.pet);
    if (petSpr) {
      targetCtx.drawImage(petSpr, 175, 220, 260, 260);
    }
  }

  targetCtx.restore();
}
