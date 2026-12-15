import { DollBaseId, ExpressionPoseId, PaperTypeId } from './types';
import { TAU, Y, createCanvas, rgba, shade } from './textures';

export interface PaperMeta {
  id: PaperTypeId;
  name: string;
  sub: string;
  swatch: string;
  accent: string;
}

export const PAPER_TYPES: PaperMeta[] = [
  { id: 'crochet', name: 'Crochê Clássico', sub: 'FIOS & PONTOS', swatch: '#F6E7CE', accent: '#C4623C' },
  { id: 'kraft', name: 'Papel Kraft', sub: 'FIBRA NATURAL', swatch: '#C99E6B', accent: '#6B4623' },
  { id: 'holographic', name: 'Holográfico', sub: 'ARCO-ÍRIS BRILHO', swatch: '#C4B5FD', accent: '#22D3EE' },
  { id: 'glitter', name: 'Papel Glitter', sub: 'CINTILANTE', swatch: '#FBCFE8', accent: '#FACC15' },
  { id: 'sheet_music', name: 'Partitura Musical', sub: 'NOTAS & CLAVES', swatch: '#FEF3C7', accent: '#3F2A1D' },
  { id: 'origami', name: 'Origami Dobrado', sub: 'VINCOS GEOMÉTRICOS', swatch: '#FDA4AF', accent: '#E11D48' },
  { id: 'newspaper', name: 'Papel Jornal', sub: 'KIRIGAMI PURO', swatch: '#E5E7EB', accent: '#374151' },
  { id: 'watercolor', name: 'Aquarela', sub: 'MANCHAS SUAVES', swatch: '#BAE6FD', accent: '#F472B6' },
  { id: 'cardboard', name: 'Papelão Ondulado', sub: 'TEXTURA CRAFT', swatch: '#B68A5A', accent: '#5A3D22' },
  { id: 'pastel', name: 'Cartolina Pastel', sub: 'FOSCO MACIO', swatch: '#FDE68A', accent: '#A7F3D0' },
  { id: 'starry', name: 'Papel Estrelado', sub: 'CÉU NOTURNO', swatch: '#312E81', accent: '#FDE047' },
  { id: 'grid_notebook', name: 'Caderno Escolar', sub: 'QUADRICULADO', swatch: '#F8FAFC', accent: '#60A5FA' },
];

const paperPatternCache = new Map<PaperTypeId, HTMLCanvasElement>();

export function getPaperOverlayTile(paper: PaperTypeId): HTMLCanvasElement | null {
  if (paper === 'crochet') return null;
  const cached = paperPatternCache.get(paper);
  if (cached) return cached;

  const s = 180;
  const c = createCanvas(s, s);
  const x = c.getContext('2d')!;

  if (paper === 'kraft') {
    x.fillStyle = 'rgba(181, 131, 78, 0.24)';
    x.fillRect(0, 0, s, s);
    x.strokeStyle = 'rgba(92, 58, 28, 0.22)';
    for (let i = 0; i < 95; i++) {
      const px = (i * 47) % s;
      const py = (i * 73) % s;
      x.lineWidth = 1.2;
      x.beginPath();
      x.moveTo(px, py);
      x.lineTo(px + ((i % 5) - 2) * 4, py + ((i % 3) + 2) * 3);
      x.stroke();
    }
  } else if (paper === 'holographic') {
    const g = x.createLinearGradient(0, 0, s, s);
    g.addColorStop(0, 'rgba(244, 114, 182, 0.28)');
    g.addColorStop(0.25, 'rgba(250, 204, 21, 0.24)');
    g.addColorStop(0.5, 'rgba(52, 211, 153, 0.26)');
    g.addColorStop(0.75, 'rgba(56, 189, 248, 0.28)');
    g.addColorStop(1, 'rgba(167, 139, 250, 0.28)');
    x.fillStyle = g;
    x.fillRect(0, 0, s, s);
    x.strokeStyle = 'rgba(255,255,255,0.42)';
    x.lineWidth = 2;
    for (let i = -s; i < s * 2; i += 28) {
      x.beginPath();
      x.moveTo(i, 0);
      x.lineTo(i + s, s);
      x.stroke();
    }
  } else if (paper === 'glitter') {
    for (let i = 0; i < 140; i++) {
      const px = (i * 67 + 13) % s;
      const py = (i * 89 + 29) % s;
      const r = 1.2 + (i % 3) * 0.9;
      x.fillStyle =
        i % 3 === 0
          ? 'rgba(255,255,255,0.68)'
          : i % 3 === 1
          ? 'rgba(253,224,71,0.55)'
          : 'rgba(244,114,182,0.45)';
      x.beginPath();
      x.arc(px, py, r, 0, TAU);
      x.fill();
    }
  } else if (paper === 'sheet_music') {
    x.fillStyle = 'rgba(254, 243, 199, 0.30)';
    x.fillRect(0, 0, s, s);
    x.strokeStyle = 'rgba(63, 42, 29, 0.35)';
    x.lineWidth = 1.2;
    for (let b = 0; b < 3; b++) {
      const y0 = 22 + b * 56;
      for (let l = 0; l < 5; l++) {
        x.beginPath();
        x.moveTo(0, y0 + l * 6);
        x.lineTo(s, y0 + l * 6);
        x.stroke();
      }
      x.fillStyle = 'rgba(42, 26, 16, 0.52)';
      for (let n = 0; n < 5; n++) {
        const nx = 18 + n * 34 + (b % 2) * 10;
        const ny = y0 + ((n * 7 + b * 3) % 4) * 6;
        x.beginPath();
        x.ellipse(nx, ny, 4.5, 3.2, -0.35, 0, TAU);
        x.fill();
        x.beginPath();
        x.moveTo(nx + 4, ny);
        x.lineTo(nx + 4, ny - 16);
        x.stroke();
      }
    }
  } else if (paper === 'origami') {
    x.strokeStyle = 'rgba(255,255,255,0.42)';
    x.lineWidth = 2;
    for (let y = 0; y < s; y += 45) {
      for (let xx = 0; xx < s; xx += 45) {
        x.fillStyle = (xx + y) % 90 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.08)';
        x.beginPath();
        x.moveTo(xx, y);
        x.lineTo(xx + 45, y);
        x.lineTo(xx, y + 45);
        x.closePath();
        x.fill();
        x.stroke();
      }
    }
  } else if (paper === 'newspaper') {
    x.fillStyle = 'rgba(229, 231, 235, 0.32)';
    x.fillRect(0, 0, s, s);
    x.fillStyle = 'rgba(31, 41, 55, 0.38)';
    for (let col = 0; col < 3; col++) {
      const cx = 10 + col * 58;
      x.fillRect(cx, 12, 48, 7);
      for (let ln = 0; ln < 12; ln++) {
        x.fillRect(cx, 26 + ln * 12, 46 - ((ln * 7 + col * 5) % 14), 3);
      }
    }
  } else if (paper === 'watercolor') {
    const blobs = [
      [35, 45, 58, 'rgba(56, 189, 248, 0.22)'],
      [125, 65, 64, 'rgba(244, 114, 182, 0.22)'],
      [85, 138, 62, 'rgba(250, 204, 21, 0.2)'],
    ] as const;
    blobs.forEach(([bx, by, br, col]) => {
      const rg = x.createRadialGradient(bx, by, 4, bx, by, br);
      rg.addColorStop(0, col);
      rg.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = rg;
      x.beginPath();
      x.arc(bx, by, br, 0, TAU);
      x.fill();
    });
  } else if (paper === 'cardboard') {
    for (let y = 0; y < s; y += 10) {
      x.fillStyle = y % 20 === 0 ? 'rgba(65, 38, 16, 0.22)' : 'rgba(255, 224, 184, 0.16)';
      x.fillRect(0, y, s, 5);
    }
  } else if (paper === 'pastel') {
    const g = x.createLinearGradient(0, 0, s, s);
    g.addColorStop(0, 'rgba(253, 230, 138, 0.2)');
    g.addColorStop(1, 'rgba(167, 243, 208, 0.2)');
    x.fillStyle = g;
    x.fillRect(0, 0, s, s);
  } else if (paper === 'starry') {
    x.fillStyle = 'rgba(30, 27, 75, 0.24)';
    x.fillRect(0, 0, s, s);
    x.fillStyle = 'rgba(253, 224, 71, 0.65)';
    for (let i = 0; i < 16; i++) {
      const px = (i * 53 + 17) % s;
      const py = (i * 71 + 11) % s;
      x.beginPath();
      x.arc(px, py, i % 3 === 0 ? 3.2 : 1.8, 0, TAU);
      x.fill();
    }
  } else if (paper === 'grid_notebook') {
    x.strokeStyle = 'rgba(59, 130, 246, 0.28)';
    x.lineWidth = 1.4;
    for (let i = 0; i <= s; i += 22) {
      x.beginPath();
      x.moveTo(i, 0);
      x.lineTo(i, s);
      x.moveTo(0, i);
      x.lineTo(s, i);
      x.stroke();
    }
  }

  paperPatternCache.set(paper, c);
  return c;
}

export interface DollBaseMeta {
  id: DollBaseId;
  name: string;
  sub: string;
  skin: string;
  blush: string;
  earKind: 'human' | 'cat' | 'robot' | 'capy' | 'elf' | 'bear' | 'horn' | 'wing' | 'none';
  extraKind: 'none' | 'fangs' | 'antenna' | 'robot_seams' | 'mermaid_fin' | 'halo' | 'stitches' | 'origami_fold' | 'panda_patches' | 'fox_muzzle';
}

export const DOLL_BASES: DollBaseMeta[] = [
  { id: 'classic', name: 'Amigurumi Clássica', sub: 'BONECA ORIGINAL', skin: '#F3D7B8', blush: '#E79AA0', earKind: 'human', extraKind: 'none' },
  { id: 'kitty', name: 'Gatinha Kawaii', sub: 'ORELHAS + BIGODINHOS', skin: '#FCE7F3', blush: '#FB7185', earKind: 'cat', extraKind: 'none' },
  { id: 'robot', name: 'Robôzinha Retrô', sub: 'ANTENA + PARAFUSOS', skin: '#CBD5E1', blush: '#38BDF8', earKind: 'robot', extraKind: 'robot_seams' },
  { id: 'capybara', name: 'Capivara Fofa', sub: 'PELAGEM CARAMELO', skin: '#D4A373', blush: '#E07A5F', earKind: 'capy', extraKind: 'fox_muzzle' },
  { id: 'vampire', name: 'Vampirinha Doce', sub: 'PRESINHAS + MORCEGO', skin: '#EDE9FE', blush: '#F472B6', earKind: 'elf', extraKind: 'fangs' },
  { id: 'mermaid', name: 'Sereia Pérola', sub: 'BRILHO MARINHO', skin: '#CFFAFE', blush: '#F9A8D4', earKind: 'elf', extraKind: 'mermaid_fin' },
  { id: 'alien', name: 'Alienzinha Galáxia', sub: 'ANTENAS NEON', skin: '#BBF7D0', blush: '#22D3EE', earKind: 'none', extraKind: 'antenna' },
  { id: 'fairy', name: 'Fadinha do Bosque', sub: 'ORELHAS ÉLFICAS', skin: '#FEF3C7', blush: '#FDA4AF', earKind: 'elf', extraKind: 'none' },
  { id: 'bear', name: 'Ursinha Mel', sub: 'ORELHAS REDONDAS', skin: '#E6CCB2', blush: '#E07A5F', earKind: 'bear', extraKind: 'fox_muzzle' },
  { id: 'panda', name: 'Pandinha Bambu', sub: 'MANCHAS NOS OLHOS', skin: '#F8FAFC', blush: '#FDA4AF', earKind: 'bear', extraKind: 'panda_patches' },
  { id: 'fox', name: 'Raposinha Laranja', sub: 'ORELHAS PONTUDAS', skin: '#FDBA74', blush: '#F43F5E', earKind: 'cat', extraKind: 'fox_muzzle' },
  { id: 'devil', name: 'Diabinha Travessa', sub: 'CHIFRINHOS FOFOS', skin: '#FECDD3', blush: '#FB7185', earKind: 'horn', extraKind: 'fangs' },
  { id: 'angel', name: 'Anjinha Nuvem', sub: 'AURÉOLA DOURADA', skin: '#FFF7ED', blush: '#FBBF24', earKind: 'human', extraKind: 'halo' },
  { id: 'skeleton', name: 'Caveirinha Cute', sub: 'PONTOS COSTURADOS', skin: '#F1F5F9', blush: '#C084FC', earKind: 'human', extraKind: 'stitches' },
  { id: 'witch', name: 'Bruxinha Mágica', sub: 'PELE MENTA + ESTRELA', skin: '#D9F99D', blush: '#A855F7', earKind: 'elf', extraKind: 'none' },
  { id: 'origami_doll', name: 'Boneca Origami', sub: 'DOBRADURA PAPEL', skin: '#FEF9C3', blush: '#FB923C', earKind: 'human', extraKind: 'origami_fold' },
];

export const EXPRESSION_POSES: Array<{ id: ExpressionPoseId; name: string; sub: string }> = [
  { id: 'normal', name: 'Natural', sub: 'OLHAR DOCE' },
  { id: 'happy', name: 'Feliz', sub: 'SORRISO ABERTO' },
  { id: 'surprised', name: 'Surpresa', sub: 'BOCA DE "O"' },
  { id: 'wink', name: 'Piscadinha', sub: 'CHARME KAWAII' },
  { id: 'excited', name: 'Empolgada', sub: 'BRILHO NOS OLHOS' },
  { id: 'love', name: 'Apaixonada', sub: 'OLHOS CORAÇÃO' },
  { id: 'star_eyes', name: 'Estrela Pop', sub: 'OLHOS ESTRELA' },
  { id: 'sleepy', name: 'Dorminhoca', sub: 'SONINHO BOM' },
  { id: 'cheeky', name: 'Sapeca', sub: 'LINGUINHA PRA FORA' },
  { id: 'shy', name: 'Tímida', sub: 'CORADA DE VERGONHA' },
  { id: 'singing', name: 'Cantando', sub: 'SHOW NO PALCO' },
  { id: 'dancing', name: 'Dançando', sub: 'BRAÇOS NO RITMO' },
  { id: 'victory', name: 'Pose Vitória', sub: 'CLÁSSICA KAWAII' },
  { id: 'waving', name: 'Acenando', sub: 'OI AMIGUINHOS!' },
  { id: 'spinning', name: 'Girando', sub: 'RODOPIO ALEGRE' },
  { id: 'jumping', name: 'Pulando', sub: 'SALTO DE ALEGRIA' },
];

export function drawDollBaseExtras(
  x: CanvasRenderingContext2D,
  base: DollBaseMeta
) {
  const skin = base.skin;
  const dark = shade(skin, -0.35);

  x.save();
  // Ears
  if (base.earKind === 'cat') {
    [-1, 1].forEach((s) => {
      x.fillStyle = skin;
      x.strokeStyle = dark;
      x.lineWidth = 5;
      x.beginPath();
      x.moveTo(s * 75, -145);
      x.lineTo(s * 145, -235);
      x.lineTo(s * 155, -100);
      x.closePath();
      x.fill();
      x.stroke();
      x.fillStyle = rgba(base.blush, 0.75);
      x.beginPath();
      x.moveTo(s * 94, -145);
      x.lineTo(s * 136, -206);
      x.lineTo(s * 140, -120);
      x.closePath();
      x.fill();
    });
  } else if (base.earKind === 'bear' || base.earKind === 'capy') {
    [-1, 1].forEach((s) => {
      x.fillStyle = skin;
      x.strokeStyle = dark;
      x.lineWidth = 5;
      x.beginPath();
      x.arc(s * 132, -134, base.earKind === 'capy' ? 32 : 44, 0, TAU);
      x.fill();
      x.stroke();
      x.fillStyle = rgba(shade(skin, -0.22), 0.7);
      x.beginPath();
      x.arc(s * 132, -134, base.earKind === 'capy' ? 16 : 23, 0, TAU);
      x.fill();
    });
  } else if (base.earKind === 'elf') {
    [-1, 1].forEach((s) => {
      x.fillStyle = skin;
      x.strokeStyle = dark;
      x.lineWidth = 4.5;
      x.beginPath();
      x.moveTo(s * 145, 6);
      x.quadraticCurveTo(s * 218, -18, s * 224, -44);
      x.quadraticCurveTo(s * 194, 34, s * 145, 50);
      x.closePath();
      x.fill();
      x.stroke();
    });
  } else if (base.earKind === 'robot') {
    [-1, 1].forEach((s) => {
      x.fillStyle = '#64748B';
      x.strokeStyle = '#1E293B';
      x.lineWidth = 4;
      x.beginPath();
      x.roundRect(s > 0 ? 152 : -184, -8, 32, 68, 8);
      x.fill();
      x.stroke();
    });
    x.strokeStyle = '#475569';
    x.lineWidth = 6;
    x.beginPath();
    x.moveTo(0, -172);
    x.lineTo(0, -238);
    x.stroke();
    x.fillStyle = '#38BDF8';
    x.beginPath();
    x.arc(0, -246, 16, 0, TAU);
    x.fill();
  } else if (base.earKind === 'horn') {
    [-1, 1].forEach((s) => {
      x.fillStyle = '#E11D48';
      x.strokeStyle = '#881337';
      x.lineWidth = 4;
      x.beginPath();
      x.moveTo(s * 68, -152);
      x.quadraticCurveTo(s * 116, -235, s * 86, -242);
      x.quadraticCurveTo(s * 102, -180, s * 115, -142);
      x.closePath();
      x.fill();
      x.stroke();
    });
  }

  // Head extras
  if (base.extraKind === 'antenna') {
    [-1, 1].forEach((s) => {
      x.strokeStyle = '#16A34A';
      x.lineWidth = 6;
      x.beginPath();
      x.moveTo(s * 56, -162);
      x.quadraticCurveTo(s * 88, -226, s * 108, -236);
      x.stroke();
      x.fillStyle = '#22D3EE';
      x.beginPath();
      x.arc(s * 110, -240, 15, 0, TAU);
      x.fill();
    });
  } else if (base.extraKind === 'halo') {
    x.strokeStyle = '#FACC15';
    x.lineWidth = 10;
    x.beginPath();
    x.ellipse(0, -225, 92, 22, 0, 0, TAU);
    x.stroke();
    x.strokeStyle = '#FEF08A';
    x.lineWidth = 4;
    x.stroke();
  } else if (base.extraKind === 'panda_patches') {
    [-1, 1].forEach((s) => {
      x.fillStyle = '#1E293B';
      x.beginPath();
      x.ellipse(s * 64, 18, 46, 52, s * -0.25, 0, TAU);
      x.fill();
    });
  } else if (base.extraKind === 'robot_seams') {
    x.strokeStyle = 'rgba(51, 65, 85, 0.45)';
    x.lineWidth = 3;
    x.setLineDash([8, 6]);
    x.beginPath();
    x.moveTo(-140, -54);
    x.lineTo(140, -54);
    x.stroke();
    x.setLineDash([]);
  } else if (base.extraKind === 'origami_fold') {
    x.strokeStyle = 'rgba(217, 119, 6, 0.35)';
    x.lineWidth = 3;
    x.beginPath();
    x.moveTo(0, -172);
    x.lineTo(0, 174);
    x.moveTo(-155, 22);
    x.lineTo(155, 22);
    x.stroke();
  } else if (base.extraKind === 'stitches') {
    x.strokeStyle = '#334155';
    x.lineWidth = 3.2;
    x.beginPath();
    x.moveTo(-42, 90);
    x.lineTo(42, 90);
    for (let sx = -32; sx <= 32; sx += 16) {
      x.moveTo(sx, 80);
      x.lineTo(sx, 100);
    }
    x.stroke();
  } else if (base.extraKind === 'mermaid_fin') {
    [-1, 1].forEach((s) => {
      x.fillStyle = '#67E8F9';
      x.strokeStyle = '#0E7490';
      x.lineWidth = 3.5;
      x.beginPath();
      x.moveTo(s * 145, -16);
      x.lineTo(s * 204, -54);
      x.lineTo(s * 195, 6);
      x.lineTo(s * 212, 34);
      x.lineTo(s * 145, 52);
      x.closePath();
      x.fill();
      x.stroke();
    });
  }

  // Kitty whiskers
  if (base.id === 'kitty') {
    x.strokeStyle = rgba(Y.ink, 0.6);
    x.lineWidth = 3.2;
    x.lineCap = 'round';
    [-1, 1].forEach((s) => {
      for (let i = -1; i <= 1; i++) {
        x.beginPath();
        x.moveTo(s * 112, 54 + i * 14);
        x.lineTo(s * 165, 48 + i * 20);
        x.stroke();
      }
    });
  }
  x.restore();
}

export function drawExpressionMouthAndSpecialEyes(
  x: CanvasRenderingContext2D,
  expression: ExpressionPoseId,
  blink: number,
  smile: number,
  happy: number
): boolean {
  // Returns true if special eyes (love/star_eyes/sleepy) were drawn instead of standard irises
  let drewSpecialEyes = false;
  const eyeY = 18;
  const eyeX = 64;

  if (expression === 'love') {
    drewSpecialEyes = true;
    [-1, 1].forEach((sgn) => {
      const ex = eyeX * sgn;
      x.save();
      x.translate(ex, eyeY);
      x.fillStyle = '#E11D48';
      x.strokeStyle = '#881337';
      x.lineWidth = 3;
      x.beginPath();
      x.moveTo(0, 22);
      x.bezierCurveTo(-34, -4, -30, -32, 0, -14);
      x.bezierCurveTo(30, -32, 34, -4, 0, 22);
      x.fill();
      x.stroke();
      x.fillStyle = 'rgba(255,255,255,0.85)';
      x.beginPath();
      x.arc(-10, -10, 5, 0, TAU);
      x.fill();
      x.restore();
    });
  } else if (expression === 'star_eyes') {
    drewSpecialEyes = true;
    [-1, 1].forEach((sgn) => {
      const ex = eyeX * sgn;
      x.save();
      x.translate(ex, eyeY);
      x.fillStyle = '#FACC15';
      x.strokeStyle = '#92400E';
      x.lineWidth = 3.5;
      x.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i / 10) * TAU;
        const r = i % 2 ? 14 : 30;
        if (i === 0) x.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else x.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      x.closePath();
      x.fill();
      x.stroke();
      x.restore();
    });
  } else if (expression === 'sleepy') {
    drewSpecialEyes = true;
    [-1, 1].forEach((sgn) => {
      const ex = eyeX * sgn;
      x.save();
      x.strokeStyle = Y.ink;
      x.lineWidth = 6;
      x.lineCap = 'round';
      x.beginPath();
      x.arc(ex, eyeY + 4, 24, 0.15, Math.PI - 0.15);
      x.stroke();
      x.restore();
    });
  } else if (expression === 'shy') {
    // Rosy extra blush lines
    x.save();
    x.strokeStyle = 'rgba(225, 29, 72, 0.55)';
    x.lineWidth = 3.5;
    [-108, 108].forEach((bx) => {
      for (let i = -1; i <= 1; i++) {
        x.beginPath();
        x.moveTo(bx + i * 12 - 4, 52);
        x.lineTo(bx + i * 12 + 4, 72);
        x.stroke();
      }
    });
    x.restore();
  }

  // Mouth variations
  if (expression === 'cheeky') {
    x.save();
    x.strokeStyle = Y.ink;
    x.lineWidth = 5.5;
    x.lineCap = 'round';
    x.beginPath();
    x.moveTo(-26, 90);
    x.quadraticCurveTo(0, 108, 26, 90);
    x.stroke();
    x.fillStyle = '#FB7185';
    x.strokeStyle = '#BE123C';
    x.lineWidth = 3;
    x.beginPath();
    x.arc(8, 102, 13, 0, Math.PI);
    x.fill();
    x.stroke();
    x.restore();
    return drewSpecialEyes;
  }

  if (expression === 'singing') {
    x.save();
    x.fillStyle = '#9F1239';
    x.strokeStyle = Y.ink;
    x.lineWidth = 4.5;
    x.beginPath();
    x.ellipse(0, 100, 20, 16, 0, 0, TAU);
    x.fill();
    x.stroke();
    x.restore();
    return drewSpecialEyes;
  }

  if (expression === 'sleepy') {
    x.save();
    x.strokeStyle = shade(Y.red, -0.2);
    x.lineWidth = 5;
    x.lineCap = 'round';
    x.beginPath();
    x.arc(0, 100, 9, 0, TAU);
    x.stroke();
    x.restore();
    return drewSpecialEyes;
  }

  void blink;
  void smile;
  void happy;
  return drewSpecialEyes;
}
