import { FormatMode, SceneDefinition } from './types';
import {
  Pt,
  TAU,
  Y,
  basket,
  blob,
  bunting,
  createCanvas,
  crochetFlower,
  doily,
  ellPts,
  getPat,
  hookTool,
  lerp,
  mixc,
  plantPot,
  pompon,
  rgba,
  scissors,
  setSeed,
  shade,
  woodButton,
  yarnBall,
} from './textures';

import { EXTRA_SCENES, renderExtraScene } from './scenesCatalog';

export const SCENES: SceneDefinition[] = [
  { id: 0, name: 'Ateliê de Crochê', short: 'Ateliê', tag: 'Ateliê' },
  { id: 1, name: 'Feira de Lã', short: 'Feira', tag: 'Ateliê' },
  { id: 2, name: 'Quarto Aconchegante', short: 'Quarto', tag: 'Ateliê' },
  ...EXTRA_SCENES.map((s) => ({ id: s.id, name: s.name, short: s.short, tag: s.tag })),
];

const SCENE_CANVAS_CACHE = new Map<string, HTMLCanvasElement>();
const SCENE_THUMB_CACHE = new Map<string, string>();

export interface OverlaySet {
  grain: HTMLCanvasElement;
  vig: HTMLCanvasElement;
  frame: HTMLCanvasElement;
}

function wallBase(x: CanvasRenderingContext2D, w: number, h: number, c1: string, c2: string) {
  const lg = x.createLinearGradient(0, 0, w * 0.3, h);
  lg.addColorStop(0, c1);
  lg.addColorStop(1, c2);
  x.fillStyle = lg;
  x.fillRect(0, 0, w, h);
  x.save();
  x.globalAlpha = 0.35;
  x.fillStyle = getPat(x, mixc(c1, c2, 0.5), 'weave');
  x.fillRect(0, 0, w, h);
  x.restore();
  const rg = x.createRadialGradient(w * 0.24, h * 0.14, 40, w * 0.24, h * 0.14, Math.max(w, h) * 0.72);
  rg.addColorStop(0, rgba('#FFF6E2', 0.5));
  rg.addColorStop(1, rgba('#FFF6E2', 0));
  x.fillStyle = rg;
  x.fillRect(0, 0, w, h);
}

function tableTop(
  x: CanvasRenderingContext2D,
  w: number,
  h: number,
  y: number,
  c1: string,
  c2: string
) {
  const lg = x.createLinearGradient(0, y, 0, h);
  lg.addColorStop(0, c1);
  lg.addColorStop(1, c2);
  x.fillStyle = lg;
  x.beginPath();
  x.moveTo(0, y + 26);
  x.quadraticCurveTo(w / 2, y - 26, w, y + 26);
  x.lineTo(w, h);
  x.lineTo(0, h);
  x.closePath();
  x.fill();
  x.save();
  x.globalAlpha = 0.3;
  x.strokeStyle = shade(c2, -0.25);
  x.lineWidth = 3;
  for (let i = 0; i < 16; i++) {
    const yy = y + 44 + i * 26;
    x.beginPath();
    x.moveTo(0, yy);
    x.bezierCurveTo(w * 0.3, yy + 8, w * 0.7, yy - 8, w, yy);
    x.stroke();
  }
  x.restore();
  x.strokeStyle = rgba(shade(c1, 0.35), 0.8);
  x.lineWidth = 6;
  x.beginPath();
  x.moveTo(0, y + 26);
  x.quadraticCurveTo(w / 2, y - 26, w, y + 26);
  x.stroke();
}

export function buildScenesForFormat(format: FormatMode): HTMLCanvasElement[] {
  setSeed(4242);
  const isWide = format === '16:9';
  const W = isWide ? 1920 : 1080;
  const H = isWide ? 1080 : 1920;
  const BG: HTMLCanvasElement[] = [];

  if (!isWide) {
    // 9:16 VERTICAL SHORTS (1080 x 1920)
    BG[0] = createCanvas(W, H);
    {
      const x = BG[0].getContext('2d')!;
      wallBase(x, W, H, '#F7E9D2', '#DFC49C');
      x.save();
      x.fillStyle = '#B98A55';
      x.beginPath();
      x.roundRect(60, 438, 960, 26, 10);
      x.fill();
      x.fillStyle = rgba('#8A6132', 0.5);
      x.fillRect(60, 462, 960, 10);
      x.restore();
      yarnBall(x, 168, 392, 54, Y.terra);
      yarnBall(x, 300, 398, 48, Y.olive);
      yarnBall(x, 846, 396, 50, Y.petrol);
      yarnBall(x, 960, 404, 42, Y.rose);
      x.save();
      x.fillStyle = rgba('#CFE0DA', 0.75);
      x.beginPath();
      x.roundRect(430, 346, 140, 96, 16);
      x.fill();
      x.strokeStyle = rgba('#9BB4AC', 0.9);
      x.lineWidth = 4;
      x.stroke();
      x.restore();
      for (let i = 0; i < 7; i++) {
        woodButton(x, 452 + i * 17, 412 - (i % 3) * 16, 12, i % 2 ? Y.wood : Y.terra);
      }
      x.save();
      x.translate(890, 690);
      x.rotate(-0.05);
      x.fillStyle = '#C79A62';
      x.beginPath();
      x.roundRect(-104, -104, 208, 208, 14);
      x.fill();
      x.fillStyle = Y.cream;
      x.beginPath();
      x.roundRect(-86, -86, 172, 172, 8);
      x.fill();
      const hp: Pt[] = [];
      for (let i = 0; i < 26; i++) {
        const t = (i / 26) * TAU;
        hp.push([
          16 * Math.pow(Math.sin(t), 3) * 4,
          -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 4,
        ]);
      }
      blob(x, hp, { color: Y.terra, lw: 4, sb: 10, sy: 5 });
      x.restore();
      tableTop(x, W, H, 1490, '#C99A63', '#9C6E3E');
      doily(x, 540, 1712, 336, 96, '#F3E3C8');
      basket(x, 196, 1618, 300, 236);
      yarnBall(x, 140, 1520, 62, Y.terra);
      yarnBall(x, 250, 1508, 56, Y.mustard);
      yarnBall(x, 196, 1444, 50, Y.olive);
      yarnBall(x, 880, 1640, 66, Y.petrol);
      yarnBall(x, 982, 1690, 52, Y.rose);
      hookTool(x, 760, 1790, 190, -0.22, '#D9D2C4');
      hookTool(x, 790, 1832, 170, -0.12, Y.wood);
      scissors(x, 930, 1830, 1.05, 0.22);
      for (let i = 0; i < 6; i++) {
        woodButton(x, 380 + i * 46, 1852 + (i % 2) * 18, 16, [Y.wood, Y.terra, Y.olive][i % 3]);
      }
      x.save();
      x.translate(1000, 1520);
      x.rotate(0.1);
      blob(
        x,
        [
          [-90, -40],
          [90, -40],
          [80, 40],
          [-80, 40],
        ],
        { color: Y.rose, lw: 4, sb: 12, sy: 6 }
      );
      blob(
        x,
        [
          [-80, -70],
          [86, -70],
          [76, -10],
          [-76, -10],
        ],
        { color: Y.olive, lw: 4, sb: 12, sy: 6 }
      );
      x.restore();
      plantPot(x, 110, 1250, 0.8);
    }

    BG[1] = createCanvas(W, H);
    {
      const x = BG[1].getContext('2d')!;
      wallBase(x, W, H, '#FCEBD2', '#E8C79C');
      x.save();
      for (let i = 0; i < 12; i++) {
        x.fillStyle = i % 2 ? Y.terra : Y.cream;
        x.beginPath();
        x.moveTo(i * 90 - 20, 0);
        x.lineTo(i * 90 + 70, 0);
        x.lineTo(i * 90 + 70, 190);
        x.quadraticCurveTo(i * 90 + 25, 238, i * 90 - 20, 190);
        x.closePath();
        x.fill();
      }
      x.globalAlpha = 0.25;
      x.fillStyle = getPat(x, Y.brown, 'weave');
      x.fillRect(0, 0, W, 240);
      x.restore();
      bunting(x, 300, [Y.mustard, Y.olive, Y.petrol, Y.rose, Y.cream], 90, W);
      (
        [
          [130, 1180],
          [930, 1180],
        ] as const
      ).forEach((p, i) => {
        x.save();
        x.translate(p[0], p[1]);
        x.fillStyle = '#C08A52';
        x.beginPath();
        x.roundRect(-150, -40, 300, 300, 14);
        x.fill();
        x.strokeStyle = rgba('#8A6132', 0.6);
        x.lineWidth = 5;
        for (let k = 0; k < 6; k++) {
          x.beginPath();
          x.moveTo(-150, -20 + k * 50);
          x.lineTo(150, -20 + k * 50);
          x.stroke();
        }
        x.restore();
        yarnBall(x, p[0] - 70, p[1] - 70, 58, [Y.terra, Y.petrol][i]);
        yarnBall(x, p[0] + 62, p[1] - 62, 52, [Y.mustard, Y.rose][i]);
        yarnBall(x, p[0], p[1] - 140, 48, [Y.olive, Y.beige][i]);
      });
      x.save();
      x.strokeStyle = Y.brown;
      x.lineWidth = 4;
      x.beginPath();
      x.moveTo(-10, 560);
      x.quadraticCurveTo(W / 2, 640, W + 10, 560);
      x.stroke();
      x.restore();
      for (let i = 0; i < 11; i++) {
        const t = (i + 0.5) / 11;
        const px = lerp(-10, W + 10, t);
        const py = (1 - t) * (1 - t) * 560 + 2 * (1 - t) * t * 640 + t * t * 560;
        pompon(x, px, py + 30, 24, [Y.rose, Y.mustard, Y.olive, Y.petrol, Y.cream][i % 5]);
      }
      tableTop(x, W, H, 1520, '#D3A468', '#A6743F');
      doily(x, 540, 1716, 330, 92, '#F7E9D2');
      basket(x, 190, 1660, 280, 220);
      yarnBall(x, 130, 1560, 60, Y.rose);
      yarnBall(x, 246, 1548, 54, Y.mustard);
      yarnBall(x, 886, 1660, 64, Y.olive);
      yarnBall(x, 988, 1712, 50, Y.terra);
      for (let i = 0; i < 5; i++) {
        pompon(x, 380 + i * 70, 1840, 22, [Y.cream, Y.rose, Y.petrol][i % 3]);
      }
      x.save();
      x.translate(950, 1420);
      x.rotate(-0.12);
      x.fillStyle = Y.cream;
      x.beginPath();
      x.roundRect(-96, -52, 192, 104, 10);
      x.fill();
      x.strokeStyle = Y.brown;
      x.lineWidth = 4;
      x.stroke();
      x.fillStyle = Y.brown;
      x.font = '700 44px Caveat, cursive';
      x.textAlign = 'center';
      x.fillText('lã 100%', 0, 10);
      x.restore();
    }

    BG[2] = createCanvas(W, H);
    {
      const x = BG[2].getContext('2d')!;
      wallBase(x, W, H, '#F6E2DC', '#E2C4B4');
      x.save();
      const wx = 170;
      const wy = 380;
      const ww = 400;
      const wh = 520;
      x.fillStyle = '#C79A62';
      x.beginPath();
      x.roundRect(wx - 24, wy - 24, ww + 48, wh + 48, 20);
      x.fill();
      const lg = x.createLinearGradient(wx, wy, wx + ww, wy + wh);
      lg.addColorStop(0, '#FFF6DF');
      lg.addColorStop(0.6, '#FCE7BE');
      lg.addColorStop(1, '#E9D6C0');
      x.fillStyle = lg;
      x.beginPath();
      x.roundRect(wx, wy, ww, wh, 10);
      x.fill();
      x.strokeStyle = '#C79A62';
      x.lineWidth = 14;
      x.beginPath();
      x.moveTo(wx + ww / 2, wy);
      x.lineTo(wx + ww / 2, wy + wh);
      x.moveTo(wx, wy + wh / 2);
      x.lineTo(wx + ww, wy + wh / 2);
      x.stroke();
      x.fillStyle = rgba(Y.rose, 0.85);
      x.beginPath();
      x.moveTo(wx - 40, wy - 40);
      x.quadraticCurveTo(wx + 70, wy + 220, wx - 10, wy + wh + 40);
      x.lineTo(wx - 70, wy + wh + 40);
      x.lineTo(wx - 70, wy - 40);
      x.closePath();
      x.fill();
      x.beginPath();
      x.moveTo(wx + ww + 40, wy - 40);
      x.quadraticCurveTo(wx + ww - 70, wy + 220, wx + ww + 10, wy + wh + 40);
      x.lineTo(wx + ww + 70, wy + wh + 40);
      x.lineTo(wx + ww + 70, wy - 40);
      x.closePath();
      x.fill();
      x.restore();
      const rl = x.createLinearGradient(220, 420, 900, 1500);
      rl.addColorStop(0, rgba('#FFF3D2', 0.55));
      rl.addColorStop(1, rgba('#FFF3D2', 0));
      x.fillStyle = rl;
      x.beginPath();
      x.moveTo(180, 420);
      x.lineTo(560, 420);
      x.lineTo(1080, 1560);
      x.lineTo(300, 1700);
      x.closePath();
      x.fill();
      x.save();
      x.strokeStyle = rgba(Y.brown, 0.7);
      x.lineWidth = 3;
      x.beginPath();
      x.moveTo(-10, 220);
      x.quadraticCurveTo(W / 2, 320, W + 10, 220);
      x.stroke();
      x.restore();
      for (let i = 0; i < 12; i++) {
        const t = (i + 0.5) / 12;
        const px = lerp(-10, W + 10, t);
        const py = (1 - t) * (1 - t) * 220 + 2 * (1 - t) * t * 320 + t * t * 220;
        const rg = x.createRadialGradient(px, py + 22, 2, px, py + 22, 40);
        rg.addColorStop(0, rgba('#FFE9A8', 0.95));
        rg.addColorStop(1, rgba('#FFE9A8', 0));
        x.fillStyle = rg;
        x.beginPath();
        x.arc(px, py + 22, 40, 0, TAU);
        x.fill();
        x.fillStyle = '#FFEFC0';
        x.beginPath();
        x.arc(px, py + 22, 11, 0, TAU);
        x.fill();
      }
      x.save();
      x.translate(890, 1300);
      blob(
        x,
        [
          [-160, -220],
          [160, -220],
          [180, 180],
          [-180, 180],
        ],
        { color: '#B08A6A', lw: 5, sb: 20, sy: 10, tex: 0.5, kind: 'weave' }
      );
      const bl: Pt[] = [
        [-170, -200],
        [170, -200],
        [196, 120],
        [120, 180],
        [40, 120],
        [-40, 180],
        [-120, 120],
        [-196, 180],
      ];
      blob(x, bl, { color: Y.cream, lw: 5, sb: 18, sy: 9, kind: 'lace' });
      x.save();
      x.strokeStyle = rgba(Y.terra, 0.6);
      x.lineWidth = 8;
      for (let i = -3; i <= 3; i++) {
        x.beginPath();
        x.moveTo(i * 50, -200);
        x.lineTo(i * 56, 170);
        x.stroke();
      }
      x.restore();
      x.restore();
      blob(x, ellPts(180, 1620, 140, 110, 20, 0.05), {
        color: Y.olive,
        lw: 5,
        sb: 20,
        sy: 10,
      });
      crochetFlower(x, 180, 1620, 50, Y.cream, Y.mustard, 6);
      blob(x, ellPts(340, 1700, 116, 92, 20, 0.05), {
        color: Y.rose,
        lw: 5,
        sb: 20,
        sy: 10,
      });
      plantPot(x, 960, 1620, 1.15);
      x.save();
      x.globalAlpha = 0.95;
      doily(x, 540, 1740, 400, 110, '#F2E0CE');
      x.restore();
      tableTop(x, W, H, 1790, '#D9BE9C', '#B99772');
      yarnBall(x, 110, 1852, 54, Y.mustard);
      yarnBall(x, 940, 1858, 50, Y.petrol);
    }
    return BG;
  }

  // ============================================================================
  // 16:9 LANDSCAPE YOUTUBE KIDS (1920 x 1080)
  // ============================================================================
  BG[0] = createCanvas(W, H);
  {
    const x = BG[0].getContext('2d')!;
    wallBase(x, W, H, '#F7E9D2', '#DFC49C');

    // Left shelf
    x.save();
    x.fillStyle = '#B98A55';
    x.beginPath();
    x.roundRect(110, 320, 470, 24, 10);
    x.fill();
    x.fillStyle = rgba('#8A6132', 0.45);
    x.fillRect(110, 342, 470, 9);
    x.restore();
    yarnBall(x, 185, 274, 48, Y.terra);
    yarnBall(x, 295, 280, 42, Y.olive);
    // Button jar on left shelf
    x.save();
    x.fillStyle = rgba('#CFE0DA', 0.78);
    x.beginPath();
    x.roundRect(380, 232, 130, 88, 16);
    x.fill();
    x.strokeStyle = rgba('#9BB4AC', 0.9);
    x.lineWidth = 4;
    x.stroke();
    x.restore();
    for (let i = 0; i < 6; i++) {
      woodButton(x, 402 + i * 17, 292 - (i % 3) * 14, 11, i % 2 ? Y.wood : Y.terra);
    }

    // Right shelf + crochet heart frame
    x.save();
    x.fillStyle = '#B98A55';
    x.beginPath();
    x.roundRect(1340, 320, 470, 24, 10);
    x.fill();
    x.fillStyle = rgba('#8A6132', 0.45);
    x.fillRect(1340, 342, 470, 9);
    x.restore();
    yarnBall(x, 1430, 276, 46, Y.petrol);
    yarnBall(x, 1545, 282, 40, Y.rose);
    yarnBall(x, 1650, 272, 44, Y.mustard);

    x.save();
    x.translate(1580, 520);
    x.rotate(-0.04);
    x.fillStyle = '#C79A62';
    x.beginPath();
    x.roundRect(-92, -92, 184, 184, 14);
    x.fill();
    x.fillStyle = Y.cream;
    x.beginPath();
    x.roundRect(-76, -76, 152, 152, 8);
    x.fill();
    const hp: Pt[] = [];
    for (let i = 0; i < 26; i++) {
      const t = (i / 26) * TAU;
      hp.push([
        14 * Math.pow(Math.sin(t), 3) * 4,
        -(11 * Math.cos(t) - 4 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 4,
      ]);
    }
    blob(x, hp, { color: Y.terra, lw: 4, sb: 10, sy: 5 });
    x.restore();

    // Left potted plant
    plantPot(x, 165, 720, 0.85);

    // Wide workbench table
    tableTop(x, W, H, 840, '#C99A63', '#9C6E3E');
    doily(x, W / 2, 962, 340, 74, '#F3E3C8');

    // Left yarn basket
    basket(x, 260, 930, 270, 200);
    yarnBall(x, 205, 845, 56, Y.terra);
    yarnBall(x, 310, 836, 52, Y.mustard);
    yarnBall(x, 260, 780, 46, Y.olive);

    // Right yarn balls & tools
    yarnBall(x, 1630, 935, 62, Y.petrol);
    yarnBall(x, 1745, 975, 50, Y.rose);
    hookTool(x, 1340, 965, 190, -0.18, '#D9D2C4');
    hookTool(x, 1365, 1005, 170, -0.09, Y.wood);
    scissors(x, 1500, 1010, 0.95, 0.22);
    for (let i = 0; i < 5; i++) {
      woodButton(x, 450 + i * 44, 1015 + (i % 2) * 14, 14, [Y.wood, Y.terra, Y.olive][i % 3]);
    }
  }

  // Scene 1: Feira de Lã (1920 x 1080)
  BG[1] = createCanvas(W, H);
  {
    const x = BG[1].getContext('2d')!;
    wallBase(x, W, H, '#FCEBD2', '#E8C79C');
    x.save();
    for (let i = 0; i < 22; i++) {
      x.fillStyle = i % 2 ? Y.terra : Y.cream;
      x.beginPath();
      x.moveTo(i * 90 - 20, 0);
      x.lineTo(i * 90 + 70, 0);
      x.lineTo(i * 90 + 70, 130);
      x.quadraticCurveTo(i * 90 + 25, 174, i * 90 - 20, 130);
      x.closePath();
      x.fill();
    }
    x.globalAlpha = 0.25;
    x.fillStyle = getPat(x, Y.brown, 'weave');
    x.fillRect(0, 0, W, 176);
    x.restore();
    bunting(x, 210, [Y.mustard, Y.olive, Y.petrol, Y.rose, Y.cream], 75, W);

    (
      [
        [210, 660],
        [1710, 660],
      ] as const
    ).forEach((p, i) => {
      x.save();
      x.translate(p[0], p[1]);
      x.fillStyle = '#C08A52';
      x.beginPath();
      x.roundRect(-140, -40, 280, 250, 14);
      x.fill();
      x.strokeStyle = rgba('#8A6132', 0.6);
      x.lineWidth = 5;
      for (let k = 0; k < 5; k++) {
        x.beginPath();
        x.moveTo(-140, -20 + k * 48);
        x.lineTo(140, -20 + k * 48);
        x.stroke();
      }
      x.restore();
      yarnBall(x, p[0] - 64, p[1] - 64, 52, [Y.terra, Y.petrol][i]);
      yarnBall(x, p[0] + 58, p[1] - 58, 48, [Y.mustard, Y.rose][i]);
      yarnBall(x, p[0], p[1] - 126, 44, [Y.olive, Y.beige][i]);
    });

    x.save();
    x.strokeStyle = Y.brown;
    x.lineWidth = 4;
    x.beginPath();
    x.moveTo(-10, 355);
    x.quadraticCurveTo(W / 2, 420, W + 10, 355);
    x.stroke();
    x.restore();
    for (let i = 0; i < 19; i++) {
      const t = (i + 0.5) / 19;
      const px = lerp(-10, W + 10, t);
      const py = (1 - t) * (1 - t) * 355 + 2 * (1 - t) * t * 420 + t * t * 355;
      pompon(x, px, py + 24, 20, [Y.rose, Y.mustard, Y.olive, Y.petrol, Y.cream][i % 5]);
    }

    tableTop(x, W, H, 855, '#D3A468', '#A6743F');
    doily(x, W / 2, 964, 330, 72, '#F7E9D2');
    basket(x, 290, 945, 250, 190);
    yarnBall(x, 235, 865, 54, Y.rose);
    yarnBall(x, 345, 855, 48, Y.mustard);
    yarnBall(x, 1580, 950, 56, Y.olive);
    yarnBall(x, 1690, 985, 46, Y.terra);
    for (let i = 0; i < 5; i++) {
      pompon(x, 480 + i * 64, 1020, 19, [Y.cream, Y.rose, Y.petrol][i % 3]);
    }
    x.save();
    x.translate(1480, 795);
    x.rotate(-0.1);
    x.fillStyle = Y.cream;
    x.beginPath();
    x.roundRect(-88, -46, 176, 92, 10);
    x.fill();
    x.strokeStyle = Y.brown;
    x.lineWidth = 4;
    x.stroke();
    x.fillStyle = Y.brown;
    x.font = '700 40px Caveat, cursive';
    x.textAlign = 'center';
    x.fillText('lã 100%', 0, 10);
    x.restore();
  }

  // Scene 2: Quarto Aconchegante (1920 x 1080)
  BG[2] = createCanvas(W, H);
  {
    const x = BG[2].getContext('2d')!;
    wallBase(x, W, H, '#F6E2DC', '#E2C4B4');

    x.save();
    const wx = 180;
    const wy = 210;
    const ww = 350;
    const wh = 430;
    x.fillStyle = '#C79A62';
    x.beginPath();
    x.roundRect(wx - 22, wy - 22, ww + 44, wh + 44, 18);
    x.fill();
    const lg = x.createLinearGradient(wx, wy, wx + ww, wy + wh);
    lg.addColorStop(0, '#FFF6DF');
    lg.addColorStop(0.6, '#FCE7BE');
    lg.addColorStop(1, '#E9D6C0');
    x.fillStyle = lg;
    x.beginPath();
    x.roundRect(wx, wy, ww, wh, 10);
    x.fill();
    x.strokeStyle = '#C79A62';
    x.lineWidth = 12;
    x.beginPath();
    x.moveTo(wx + ww / 2, wy);
    x.lineTo(wx + ww / 2, wy + wh);
    x.moveTo(wx, wy + wh / 2);
    x.lineTo(wx + ww, wy + wh / 2);
    x.stroke();
    x.fillStyle = rgba(Y.rose, 0.85);
    x.beginPath();
    x.moveTo(wx - 36, wy - 36);
    x.quadraticCurveTo(wx + 60, wy + 180, wx - 10, wy + wh + 36);
    x.lineTo(wx - 64, wy + wh + 36);
    x.lineTo(wx - 64, wy - 36);
    x.closePath();
    x.fill();
    x.beginPath();
    x.moveTo(wx + ww + 36, wy - 36);
    x.quadraticCurveTo(wx + ww - 60, wy + 180, wx + ww + 10, wy + wh + 36);
    x.lineTo(wx + ww + 64, wy + wh + 36);
    x.lineTo(wx + ww + 64, wy - 36);
    x.closePath();
    x.fill();
    x.restore();

    const rl = x.createLinearGradient(220, 240, 1020, 960);
    rl.addColorStop(0, rgba('#FFF3D2', 0.52));
    rl.addColorStop(1, rgba('#FFF3D2', 0));
    x.fillStyle = rl;
    x.beginPath();
    x.moveTo(190, 240);
    x.lineTo(520, 240);
    x.lineTo(1180, 980);
    x.lineTo(420, 1020);
    x.closePath();
    x.fill();

    // Fairy lights across top
    x.save();
    x.strokeStyle = rgba(Y.brown, 0.7);
    x.lineWidth = 3;
    x.beginPath();
    x.moveTo(-10, 130);
    x.quadraticCurveTo(W / 2, 220, W + 10, 130);
    x.stroke();
    x.restore();
    for (let i = 0; i < 18; i++) {
      const t = (i + 0.5) / 18;
      const px = lerp(-10, W + 10, t);
      const py = (1 - t) * (1 - t) * 130 + 2 * (1 - t) * t * 220 + t * t * 130;
      const rg = x.createRadialGradient(px, py + 20, 2, px, py + 20, 36);
      rg.addColorStop(0, rgba('#FFE9A8', 0.95));
      rg.addColorStop(1, rgba('#FFE9A8', 0));
      x.fillStyle = rg;
      x.beginPath();
      x.arc(px, py + 20, 36, 0, TAU);
      x.fill();
      x.fillStyle = '#FFEFC0';
      x.beginPath();
      x.arc(px, py + 20, 10, 0, TAU);
      x.fill();
    }

    // Cozy sofa / armchair on right
    x.save();
    x.translate(1620, 740);
    blob(
      x,
      [
        [-150, -190],
        [150, -190],
        [170, 150],
        [-170, 150],
      ],
      { color: '#B08A6A', lw: 5, sb: 20, sy: 10, tex: 0.5, kind: 'weave' }
    );
    const bl: Pt[] = [
      [-158, -170],
      [158, -170],
      [180, 100],
      [110, 155],
      [35, 100],
      [-35, 155],
      [-110, 100],
      [-180, 155],
    ];
    blob(x, bl, { color: Y.cream, lw: 5, sb: 18, sy: 9, kind: 'lace' });
    x.save();
    x.strokeStyle = rgba(Y.terra, 0.6);
    x.lineWidth = 8;
    for (let i = -3; i <= 3; i++) {
      x.beginPath();
      x.moveTo(i * 45, -170);
      x.lineTo(i * 50, 145);
      x.stroke();
    }
    x.restore();
    x.restore();

    // Cushions on left
    blob(x, ellPts(240, 860, 125, 95, 20, 0.05), {
      color: Y.olive,
      lw: 5,
      sb: 20,
      sy: 10,
    });
    crochetFlower(x, 240, 860, 44, Y.cream, Y.mustard, 6);
    blob(x, ellPts(395, 920, 105, 80, 20, 0.05), {
      color: Y.rose,
      lw: 5,
      sb: 20,
      sy: 10,
    });
    plantPot(x, 1740, 870, 1.0);

    tableTop(x, W, H, 925, '#D9BE9C', '#B99772');
    x.save();
    x.globalAlpha = 0.95;
    doily(x, W / 2, 968, 370, 78, '#F2E0CE');
    x.restore();
    yarnBall(x, 160, 1000, 50, Y.mustard);
    yarnBall(x, 1460, 1005, 48, Y.petrol);
  }

  for (let i = 0; i <= 2; i++) {
    SCENE_CANVAS_CACHE.set(`${format}:${i}`, BG[i]);
  }
  return BG;
}

export function getSceneCanvas(format: FormatMode, sceneId: number, bgFallback?: HTMLCanvasElement[]): HTMLCanvasElement {
  const safeId = ((sceneId % SCENES.length) + SCENES.length) % SCENES.length;
  const key = `${format}:${safeId}`;
  const cached = SCENE_CANVAS_CACHE.get(key);
  if (cached) return cached;
  if (safeId <= 2) {
    const built = bgFallback?.[safeId];
    if (built) {
      SCENE_CANVAS_CACHE.set(key, built);
      return built;
    }
    const baseBgs = buildScenesForFormat(format);
    return baseBgs[safeId];
  }
  const extra = renderExtraScene(format, safeId);
  SCENE_CANVAS_CACHE.set(key, extra);
  return extra;
}

export function getSceneThumb(format: FormatMode, sceneId: number, bgFallback?: HTMLCanvasElement[]): string {
  const safeId = ((sceneId % SCENES.length) + SCENES.length) % SCENES.length;
  const key = `${format}:${safeId}`;
  const cached = SCENE_THUMB_CACHE.get(key);
  if (cached) return cached;
  const bg = getSceneCanvas(format, safeId, bgFallback);
  const w = format === '16:9' ? 160 : 90;
  const h = format === '16:9' ? 90 : 160;
  const c = createCanvas(w, h);
  const x = c.getContext('2d')!;
  x.drawImage(bg, 0, 0, bg.width, bg.height, 0, 0, w, h);
  const url = c.toDataURL('image/jpeg', 0.8);
  SCENE_THUMB_CACHE.set(key, url);
  return url;
}

export function buildOverlaysForFormat(format: FormatMode, channelTitle: string): OverlaySet {
  const isWide = format === '16:9';
  const W = isWide ? 1920 : 1080;
  const H = isWide ? 1080 : 1920;

  const gt = createCanvas(160, 160);
  const gx = gt.getContext('2d')!;
  const id = gx.createImageData(160, 160);
  for (let i = 0; i < id.data.length; i += 4) {
    const v = 200 + Math.random() * 55;
    id.data[i] = v;
    id.data[i + 1] = v * 0.96;
    id.data[i + 2] = v * 0.86;
    id.data[i + 3] = Math.random() * 70;
  }
  gx.putImageData(id, 0, 0);

  const grain = createCanvas(W, H);
  {
    const x = grain.getContext('2d')!;
    x.fillStyle = x.createPattern(gt, 'repeat')!;
    x.fillRect(0, 0, W, H);
  }

  const vig = createCanvas(W, H);
  {
    const x = vig.getContext('2d')!;
    const maxDim = Math.max(W, H);
    const rg = x.createRadialGradient(W / 2, H * 0.45, maxDim * 0.24, W / 2, H * 0.5, maxDim * 0.72);
    rg.addColorStop(0, 'rgba(60,34,18,0)');
    rg.addColorStop(0.72, 'rgba(60,34,18,.14)');
    rg.addColorStop(1, 'rgba(48,26,12,.42)');
    x.fillStyle = rg;
    x.fillRect(0, 0, W, H);
    const lg = x.createLinearGradient(0, 0, W * 0.6, H * 0.5);
    lg.addColorStop(0, 'rgba(255,244,214,.20)');
    lg.addColorStop(1, 'rgba(255,244,214,0)');
    x.fillStyle = lg;
    x.fillRect(0, 0, W, H);
  }

  const frame = createCanvas(W, H);
  {
    const x = frame.getContext('2d')!;
    setSeed(9911);
    const m = isWide ? 24 : 30;
    x.save();
    x.strokeStyle = Y.cream;
    x.lineWidth = isWide ? 24 : 30;
    x.lineJoin = 'round';
    x.beginPath();
    x.roundRect(m, m, W - m * 2, H - m * 2, 30);
    x.stroke();
    x.strokeStyle = rgba(Y.brown, 0.55);
    x.lineWidth = 3;
    x.beginPath();
    x.roundRect(m + 14, m + 14, W - m * 2 - 28, H - m * 2 - 28, 24);
    x.stroke();
    x.setLineDash([13, 13]);
    x.strokeStyle = rgba(Y.terra, 0.85);
    x.lineWidth = 5;
    x.beginPath();
    x.roundRect(m + 2, m + 2, W - m * 2 - 4, H - m * 2 - 4, 28);
    x.stroke();
    x.setLineDash([]);

    x.fillStyle = Y.cream;
    x.strokeStyle = rgba(Y.brown, 0.35);
    x.lineWidth = 2.4;
    const sc = (px: number, py: number) => {
      x.beginPath();
      x.arc(px, py, 14, 0, TAU);
      x.fill();
      x.stroke();
    };
    for (let px = m + 40; px < W - m - 20; px += 44) {
      sc(px, m - 5);
      sc(px, H - m + 5);
    }
    for (let py = m + 40; py < H - m - 20; py += 44) {
      sc(m - 5, py);
      sc(W - m + 5, py);
    }
    x.restore();

    crochetFlower(x, 60, 60, 30, Y.rose, Y.mustard, 6);
    crochetFlower(x, W - 60, 60, 30, Y.olive, Y.cream, 6);
    crochetFlower(x, 60, H - 60, 30, Y.mustard, Y.terra, 6);
    crochetFlower(x, W - 60, H - 60, 30, Y.petrol, Y.cream, 6);

    const title = channelTitle.trim() || 'Crochet Doll  ✿  Dress to Impress';
    x.save();
    x.translate(isWide ? 360 : W / 2, isWide ? 76 : 96);
    x.rotate(-0.012);
    const labelW = isWide ? 560 : 660;
    const labelH = isWide ? 68 : 88;
    x.fillStyle = rgba('#F8EEDC', 0.94);
    x.beginPath();
    x.roundRect(-labelW / 2, -labelH / 2, labelW, labelH, 14);
    x.fill();
    x.strokeStyle = rgba(Y.brown, 0.5);
    x.lineWidth = 3;
    x.setLineDash([10, 8]);
    x.beginPath();
    x.roundRect(-labelW / 2 + 10, -labelH / 2 + 10, labelW - 20, labelH - 20, 10);
    x.stroke();
    x.setLineDash([]);
    x.fillStyle = Y.brown;
    x.font = isWide ? '700 36px Caveat, cursive' : '700 46px Caveat, cursive';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(title, 0, 3);
    x.restore();

    const tapeOffsets = isWide
      ? [
          [360 - 270, 56, -0.3],
          [360 + 270, 96, 0.28],
        ]
      : [
          [W / 2 - 320, 72, -0.3],
          [W / 2 + 320, 120, 0.28],
        ];
    tapeOffsets.forEach((t) => {
      x.save();
      x.translate(t[0], t[1]);
      x.rotate(t[2]);
      x.fillStyle = rgba(Y.mustard, 0.55);
      x.fillRect(-46, -16, 92, 32);
      x.strokeStyle = rgba(Y.brown, 0.25);
      x.lineWidth = 2;
      x.strokeRect(-46, -16, 92, 32);
      x.restore();
    });
  }

  return { grain, vig, frame };
}
