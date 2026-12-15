import { FormatMode, SceneDefinition } from './types';
import {
  Pt,
  TAU,
  Y,
  blob,
  bunting,
  createCanvas,
  crochetFlower,
  doily,
  ellPts,
  getPat,
  pompon,
  rgba,
  setSeed,
  shade,
} from './textures';

export interface ExtraSceneDef extends SceneDefinition {
  theme:
    | 'kpop'
    | 'space'
    | 'undersea'
    | 'forest'
    | 'castle'
    | 'junina'
    | 'sakura'
    | 'beach'
    | 'neon_city'
    | 'bakery'
    | 'library'
    | 'circus'
    | 'amusement'
    | 'butterfly'
    | 'candy'
    | 'tv_studio'
    | 'lab'
    | 'snow'
    | 'desert'
    | 'sunset';
}

export const EXTRA_SCENES: ExtraSceneDef[] = [
  { id: 3, name: 'Palco K-Pop Popstar', short: 'Palco K-Pop', tag: 'Show', theme: 'kpop' },
  { id: 4, name: 'Estação Espacial', short: 'Espaço', tag: 'Galáxia', theme: 'space' },
  { id: 5, name: 'Fundo do Mar Sereia', short: 'Fundo do Mar', tag: 'Marinho', theme: 'undersea' },
  { id: 6, name: 'Floresta Encantada', short: 'Floresta', tag: 'Fadas', theme: 'forest' },
  { id: 7, name: 'Castelo Medieval Papel', short: 'Castelo', tag: 'Fantasia', theme: 'castle' },
  { id: 8, name: 'Arraial Festa Junina', short: 'Arraial', tag: 'Festa', theme: 'junina' },
  { id: 9, name: 'Rua Sakura Tóquio', short: 'Tóquio', tag: 'Viagem', theme: 'sakura' },
  { id: 10, name: 'Praia Tropical Verão', short: 'Praia', tag: 'Verão', theme: 'beach' },
  { id: 11, name: 'Cidade Neon Cyberpunk', short: 'Cidade Neon', tag: 'Urbano', theme: 'neon_city' },
  { id: 12, name: 'Padaria Kawaii Doce', short: 'Padaria', tag: 'Fofo', theme: 'bakery' },
  { id: 13, name: 'Biblioteca Mágica', short: 'Biblioteca', tag: 'Magia', theme: 'library' },
  { id: 14, name: 'Circo Vintage Papel', short: 'Circo', tag: 'Show', theme: 'circus' },
  { id: 15, name: 'Parque de Diversões', short: 'Parque', tag: 'Festa', theme: 'amusement' },
  { id: 16, name: 'Jardim das Borboletas', short: 'Jardim', tag: 'Natureza', theme: 'butterfly' },
  { id: 17, name: 'Planeta Doce Candy', short: 'Planeta Doce', tag: 'Fantasia', theme: 'candy' },
  { id: 18, name: 'Estúdio TV Kids', short: 'Estúdio TV', tag: 'Show', theme: 'tv_studio' },
  { id: 19, name: 'Laboratório Secreto', short: 'Laboratório', tag: 'Ciência', theme: 'lab' },
  { id: 20, name: 'Montanha Nevada', short: 'Neve', tag: 'Inverno', theme: 'snow' },
  { id: 21, name: 'Deserto das Pirâmides', short: 'Deserto', tag: 'Viagem', theme: 'desert' },
  { id: 22, name: 'Pôr do Sol Dourado', short: 'Pôr do Sol', tag: 'Natureza', theme: 'sunset' },
];

function drawPaperHills(
  x: CanvasRenderingContext2D,
  W: number,
  H: number,
  colors: string[],
  baseRatio: number
) {
  colors.forEach((col, i) => {
    const y0 = H * (baseRatio + i * 0.055);
    x.save();
    x.shadowColor = 'rgba(20, 12, 8, 0.24)';
    x.shadowBlur = 18;
    x.shadowOffsetY = -6;
    x.fillStyle = col;
    x.beginPath();
    x.moveTo(0, H);
    x.lineTo(0, y0);
    for (let px = 0; px <= W; px += W / 8) {
      const py = y0 + Math.sin(px * 0.005 + i * 1.6) * (H * 0.032);
      x.lineTo(px, py);
    }
    x.lineTo(W, H);
    x.closePath();
    x.fill();
    x.strokeStyle = 'rgba(255,255,255,0.45)';
    x.lineWidth = 4;
    x.stroke();
    x.restore();
  });
}

function drawPaperClouds(
  x: CanvasRenderingContext2D,
  W: number,
  H: number,
  color = '#FFFFFF',
  yScale = 1
) {
  const clouds = [
    [W * 0.16, H * 0.16 * yScale, 74],
    [W * 0.5, H * 0.12 * yScale, 86],
    [W * 0.84, H * 0.19 * yScale, 70],
  ];
  clouds.forEach(([cx, cy, r]) => {
    x.save();
    x.shadowColor = 'rgba(30,20,10,0.18)';
    x.shadowBlur = 14;
    x.shadowOffsetY = 6;
    x.fillStyle = color;
    x.beginPath();
    x.arc(cx - r * 0.65, cy + r * 0.15, r * 0.58, 0, TAU);
    x.arc(cx, cy, r * 0.8, 0, TAU);
    x.arc(cx + r * 0.65, cy + r * 0.15, r * 0.58, 0, TAU);
    x.fill();
    x.restore();
  });
}

function drawPaperFloor(
  x: CanvasRenderingContext2D,
  W: number,
  H: number,
  floorY: number,
  c1: string,
  c2: string,
  doilyColor = '#FFF8EE'
) {
  const g = x.createLinearGradient(0, floorY, 0, H);
  g.addColorStop(0, c1);
  g.addColorStop(1, c2);
  x.fillStyle = g;
  x.beginPath();
  x.moveTo(0, floorY + 24);
  x.quadraticCurveTo(W / 2, floorY - 22, W, floorY + 24);
  x.lineTo(W, H);
  x.lineTo(0, H);
  x.closePath();
  x.fill();
  x.strokeStyle = 'rgba(255,255,255,0.6)';
  x.lineWidth = 6;
  x.stroke();
  doily(x, W / 2, floorY + (H - floorY) * 0.44, W > H ? 340 : 330, W > H ? 74 : 94, doilyColor);
}

export function renderExtraScene(format: FormatMode, sceneId: number): HTMLCanvasElement {
  const isWide = format === '16:9';
  const W = isWide ? 1920 : 1080;
  const H = isWide ? 1080 : 1920;
  const floorY = isWide ? 845 : 1500;
  const def = EXTRA_SCENES.find((s) => s.id === sceneId) || EXTRA_SCENES[0];
  const c = createCanvas(W, H);
  const x = c.getContext('2d')!;
  setSeed(9000 + sceneId * 73);

  const sky = (c1: string, c2: string) => {
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, c1);
    g.addColorStop(1, c2);
    x.fillStyle = g;
    x.fillRect(0, 0, W, H);
    x.save();
    x.globalAlpha = 0.2;
    x.fillStyle = getPat(x, c2, 'weave');
    x.fillRect(0, 0, W, H);
    x.restore();
  };

  const t = def.theme;
  if (t === 'kpop') {
    sky('#1E1B4B', '#701A75');
    // Spotlights
    [-1, 1].forEach((s) => {
      const lx = s < 0 ? W * 0.16 : W * 0.84;
      const sg = x.createLinearGradient(lx, 0, W * 0.5, floorY);
      sg.addColorStop(0, 'rgba(244,114,182,0.45)');
      sg.addColorStop(1, 'rgba(56,189,248,0)');
      x.fillStyle = sg;
      x.beginPath();
      x.moveTo(lx - 40, 0);
      x.lineTo(lx + 40, 0);
      x.lineTo(W * 0.5 + s * 220, floorY);
      x.lineTo(W * 0.5 - s * 220, floorY);
      x.closePath();
      x.fill();
    });
    // LED Truss & stars
    for (let i = 0; i < 18; i++) {
      x.fillStyle = i % 2 ? '#F472B6' : '#38BDF8';
      x.beginPath();
      x.arc((i * 137) % W, 80 + ((i * 89) % (H * 0.45)), 8 + (i % 4) * 4, 0, TAU);
      x.fill();
    }
    drawPaperFloor(x, W, H, floorY, '#4C1D95', '#1E1B4B', '#F5D0FE');
  } else if (t === 'space') {
    sky('#0F172A', '#312E81');
    for (let i = 0; i < 65; i++) {
      x.fillStyle = i % 3 === 0 ? '#FDE047' : '#FFFFFF';
      x.beginPath();
      x.arc(((i * 197) % W), ((i * 131) % (H * 0.78)), 2 + (i % 3) * 1.5, 0, TAU);
      x.fill();
    }
    // Ringed paper planet
    x.save();
    x.translate(W * 0.2, H * 0.26);
    blob(x, ellPts(0, 0, 96, 96, 20), { color: '#F472B6', lw: 5 });
    x.strokeStyle = '#FDE047';
    x.lineWidth = 14;
    x.beginPath();
    x.ellipse(0, 0, 158, 36, -0.25, 0, TAU);
    x.stroke();
    x.restore();
    // Moon surface
    drawPaperFloor(x, W, H, floorY, '#CBD5E1', '#64748B', '#E2E8F0');
  } else if (t === 'undersea') {
    sky('#67E8F9', '#0E7490');
    // Light rays & bubbles
    for (let i = 0; i < 20; i++) {
      x.strokeStyle = 'rgba(255,255,255,0.65)';
      x.lineWidth = 3;
      x.beginPath();
      x.arc((i * 119) % W, 120 + ((i * 143) % (floorY - 140)), 12 + (i % 4) * 7, 0, TAU);
      x.stroke();
    }
    // Paper coral reefs
    drawPaperHills(x, W, H, ['#F472B6', '#FB7185', '#14B8A6'], isWide ? 0.66 : 0.68);
    drawPaperFloor(x, W, H, floorY, '#FDE68A', '#D97706', '#FEF3C7');
  } else if (t === 'forest') {
    sky('#DCFCE7', '#86EFAC');
    drawPaperClouds(x, W, H, '#FFFFFF');
    drawPaperHills(x, W, H, ['#4ADE80', '#22C55E', '#15803D'], isWide ? 0.62 : 0.64);
    // Paper mushrooms
    [W * 0.14, W * 0.86].forEach((mx) => {
      blob(x, [[mx - 24, floorY], [mx + 24, floorY], [mx + 18, floorY - 90], [mx - 18, floorY - 90]], { color: '#FEF3C7', lw: 4 });
      blob(x, ellPts(mx, floorY - 95, 70, 42, 16), { color: '#EF4444', lw: 4 });
      pompon(x, mx - 24, floorY - 102, 10, '#FFFFFF');
      pompon(x, mx + 22, floorY - 96, 8, '#FFFFFF');
    });
    drawPaperFloor(x, W, H, floorY, '#86EFAC', '#16A34A', '#ECFDF5');
  } else if (t === 'castle') {
    sky('#BAE6FD', '#FBCFE8');
    drawPaperClouds(x, W, H);
    // Paper Castle towers on sides
    [W * 0.15, W * 0.85].forEach((cx) => {
      blob(x, [[cx - 90, floorY], [cx + 90, floorY], [cx + 80, floorY - 360], [cx - 80, floorY - 360]], { color: '#F1F5F9', lw: 5 });
      blob(x, [[cx - 105, floorY - 360], [cx, floorY - 520], [cx + 105, floorY - 360]], { color: '#EC4899', lw: 5 });
    });
    drawPaperFloor(x, W, H, floorY, '#CBD5E1', '#94A3B8', '#FCE7F3');
  } else if (t === 'junina') {
    sky('#1E293B', '#4338CA');
    bunting(x, isWide ? 140 : 210, ['#EF4444', '#FACC15', '#22C55E', '#3B82F6', '#EC4899'], 84, W);
    bunting(x, isWide ? 240 : 340, ['#FACC15', '#3B82F6', '#EF4444', '#22C55E'], 96, W);
    // Cozy bonfire silhouette
    blob(x, [[W * 0.16, floorY], [W * 0.21, floorY - 110], [W * 0.26, floorY]], { color: '#F97316', lw: 4 });
    drawPaperFloor(x, W, H, floorY, '#D97706', '#78350F', '#FEF3C7');
  } else if (t === 'sakura') {
    sky('#FFE4E6', '#FBCFE8');
    drawPaperClouds(x, W, H, '#FFF1F2');
    // Mount Fuji paper cutout
    x.fillStyle = '#93C5FD';
    x.beginPath();
    x.moveTo(W * 0.2, floorY);
    x.lineTo(W * 0.5, H * 0.36);
    x.lineTo(W * 0.8, floorY);
    x.closePath();
    x.fill();
    x.fillStyle = '#FFFFFF';
    x.beginPath();
    x.moveTo(W * 0.42, H * 0.48);
    x.lineTo(W * 0.5, H * 0.36);
    x.lineTo(W * 0.58, H * 0.48);
    x.closePath();
    x.fill();
    for (let i = 0; i < 24; i++) {
      crochetFlower(x, (i * 113) % W, 90 + ((i * 97) % (floorY - 120)), 18, '#FDA4AF', '#FFF1F2', 5);
    }
    drawPaperFloor(x, W, H, floorY, '#FDA4AF', '#E11D48', '#FFF1F2');
  } else if (t === 'beach') {
    sky('#7DD3FC', '#E0F2FE');
    blob(x, ellPts(W * 0.82, H * 0.2, 85, 85, 20), { color: '#FACC15', lw: 5 });
    drawPaperClouds(x, W, H);
    drawPaperHills(x, W, H, ['#0EA5E9', '#38BDF8'], isWide ? 0.65 : 0.67);
    drawPaperFloor(x, W, H, floorY, '#FDE68A', '#F59E0B', '#FFFBEB');
  } else if (t === 'neon_city') {
    sky('#09090B', '#1E1B4B');
    const cols = ['#22D3EE', '#EC4899', '#A855F7', '#FACC15'];
    for (let i = 0; i < 10; i++) {
      const bx = (i / 10) * W;
      const bw = W / 9;
      const bh = 220 + ((i * 113) % 340);
      x.fillStyle = '#18181B';
      x.strokeStyle = cols[i % cols.length];
      x.lineWidth = 4;
      x.fillRect(bx, floorY - bh, bw - 8, bh);
      x.strokeRect(bx, floorY - bh, bw - 8, bh);
    }
    drawPaperFloor(x, W, H, floorY, '#312E81', '#09090B', '#E0F2FE');
  } else if (t === 'bakery') {
    sky('#FFF1F2', '#FFE4E6');
    for (let i = 0; i < 22; i++) {
      x.fillStyle = i % 2 ? '#FB7185' : '#FFFFFF';
      x.fillRect(i * (W / 20), 0, W / 20, H * 0.14);
    }
    crochetFlower(x, W * 0.16, floorY - 120, 48, '#FDBA74', '#FFF1F2', 6);
    crochetFlower(x, W * 0.84, floorY - 120, 48, '#F9A8D4', '#FFFFFF', 6);
    drawPaperFloor(x, W, H, floorY, '#FDBA74', '#EA580C', '#FFF7ED');
  } else if (t === 'library') {
    sky('#451A03', '#78350F');
    const bookCols = ['#EF4444', '#3B82F6', '#10B981', '#F59E0B', '#A855F7'];
    for (let shelf = 0; shelf < 2; shelf++) {
      const sy = H * (0.28 + shelf * 0.24);
      x.fillStyle = '#92400E';
      x.fillRect(W * 0.08, sy, W * 0.84, 22);
      for (let b = 0; b < 14; b++) {
        x.fillStyle = bookCols[(b + shelf * 2) % bookCols.length];
        x.fillRect(W * 0.1 + b * (W * 0.056), sy - 95 - (b % 3) * 14, W * 0.044, 95 + (b % 3) * 14);
      }
    }
    drawPaperFloor(x, W, H, floorY, '#B45309', '#78350F', '#FEF3C7');
  } else if (t === 'circus') {
    sky('#FEF3C7', '#FDE68A');
    for (let i = 0; i < 16; i++) {
      x.fillStyle = i % 2 ? '#EF4444' : '#FFFBEB';
      x.beginPath();
      x.moveTo(W / 2, -60);
      x.lineTo((i / 16) * W, floorY);
      x.lineTo(((i + 1) / 16) * W, floorY);
      x.closePath();
      x.fill();
    }
    bunting(x, isWide ? 160 : 230, ['#EF4444', '#FACC15', '#3B82F6'], 85, W);
    drawPaperFloor(x, W, H, floorY, '#EF4444', '#991B1B', '#FEF3C7');
  } else if (t === 'amusement') {
    sky('#BAE6FD', '#FEF08A');
    drawPaperClouds(x, W, H);
    // Ferris wheel silhouette
    x.save();
    x.translate(W * 0.22, H * 0.48);
    x.strokeStyle = '#EC4899';
    x.lineWidth = 8;
    x.beginPath();
    x.arc(0, 0, 210, 0, TAU);
    x.stroke();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      x.beginPath();
      x.moveTo(0, 0);
      x.lineTo(Math.cos(a) * 210, Math.sin(a) * 210);
      x.stroke();
      pompon(x, Math.cos(a) * 210, Math.sin(a) * 210, 22, ['#EF4444', '#FACC15', '#22C55E', '#3B82F6'][i % 4]);
    }
    x.restore();
    drawPaperFloor(x, W, H, floorY, '#34D399', '#059669', '#FEF9C3');
  } else if (t === 'butterfly') {
    sky('#ECFDF5', '#D1FAE5');
    drawPaperHills(x, W, H, ['#A7F3D0', '#6EE7B7'], isWide ? 0.68 : 0.7);
    const cols = ['#F472B6', '#FACC15', '#38BDF8', '#A78BFA'];
    for (let i = 0; i < 12; i++) {
      const bx = ((i * 193) % (W - 160)) + 80;
      const by = ((i * 151) % (floorY - 220)) + 100;
      blob(x, ellPts(bx - 16, by, 18, 24, 10), { color: cols[i % 4], lw: 3 });
      blob(x, ellPts(bx + 16, by, 18, 24, 10), { color: cols[i % 4], lw: 3 });
    }
    drawPaperFloor(x, W, H, floorY, '#86EFAC', '#22C55E', '#FFF1F2');
  } else if (t === 'candy') {
    sky('#FCE7F3', '#F5D0FE');
    drawPaperClouds(x, W, H, '#FFF1F2');
    // Giant paper lollipops
    [W * 0.16, W * 0.84].forEach((lx, idx) => {
      x.strokeStyle = '#FFFFFF';
      x.lineWidth = 18;
      x.beginPath();
      x.moveTo(lx, floorY);
      x.lineTo(lx, floorY - 260);
      x.stroke();
      blob(x, ellPts(lx, floorY - 290, 82, 82, 20), { color: idx ? '#38BDF8' : '#F43F5E', lw: 5 });
      blob(x, ellPts(lx, floorY - 290, 44, 44, 14), { color: '#FFFFFF', lw: 3 });
    });
    drawPaperFloor(x, W, H, floorY, '#F9A8D4', '#DB2777', '#FFFBEB');
  } else if (t === 'tv_studio') {
    sky('#EFF6FF', '#DBEAFE');
    // Studio curtain & "NO AR" sign
    x.fillStyle = '#EF4444';
    x.fillRect(0, 0, W * 0.08, floorY);
    x.fillRect(W * 0.92, 0, W * 0.08, floorY);
    bunting(x, isWide ? 140 : 200, ['#EF4444', '#FACC15', '#3B82F6', '#10B981'], 85, W);
    drawPaperFloor(x, W, H, floorY, '#60A5FA', '#2563EB', '#FEF9C3');
  } else if (t === 'lab') {
    sky('#ECFCCB', '#BEF264');
    for (let i = 0; i < 16; i++) {
      x.fillStyle = i % 2 ? '#22C55E' : '#38BDF8';
      x.beginPath();
      x.arc((i * 151) % W, 140 + ((i * 107) % (floorY - 200)), 14 + (i % 4) * 6, 0, TAU);
      x.fill();
    }
    drawPaperFloor(x, W, H, floorY, '#CBD5E1', '#64748B', '#D9F99D');
  } else if (t === 'snow') {
    sky('#E0F2FE', '#BAE6FD');
    drawPaperHills(x, W, H, ['#F8FAFC', '#E2E8F0'], isWide ? 0.64 : 0.68);
    for (let i = 0; i < 36; i++) {
      x.fillStyle = '#FFFFFF';
      x.beginPath();
      x.arc((i * 167) % W, (i * 119) % floorY, 5 + (i % 4) * 3, 0, TAU);
      x.fill();
    }
    drawPaperFloor(x, W, H, floorY, '#FFFFFF', '#CBD5E1', '#E0F2FE');
  } else if (t === 'desert') {
    sky('#FDE68A', '#FB923C');
    blob(x, ellPts(W * 0.8, H * 0.22, 85, 85, 20), { color: '#FEF08A', lw: 5 });
    // Paper pyramids
    const pyr = (px: number, bw: number, bh: number, c1: string) => {
      blob(x, [[px - bw / 2, floorY], [px, floorY - bh], [px + bw / 2, floorY]], { color: c1, lw: 4 });
    };
    pyr(W * 0.22, 340, 260, '#D97706');
    pyr(W * 0.8, 280, 210, '#B45309');
    drawPaperFloor(x, W, H, floorY, '#FCD34D', '#D97706', '#FEF3C7');
  } else {
    // sunset
    sky('#FDE047', '#E11D48');
    blob(x, ellPts(W * 0.5, H * 0.44, 190, 190, 24), { color: '#FEF9C3', lw: 5 });
    drawPaperHills(x, W, H, ['#FB7185', '#9F1239'], isWide ? 0.68 : 0.7);
    drawPaperFloor(x, W, H, floorY, '#F59E0B', '#9F1239', '#FEF3C7');
  }

  return c;
}
