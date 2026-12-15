import { CrochetPiece, PetId, SpriteAsset } from './types';
import {
  Pt,
  TAU,
  Y,
  blob,
  createCanvas,
  crochetFlower,
  ellPts,
  fuzzEdge,
  picotEdge,
  pompon,
  rgba,
  setSeed,
  shade,
  smoothPath,
  woodButton,
} from './textures';

export interface PetMeta {
  id: PetId;
  name: string;
  sub: string;
  color: string;
}

export const PETS: PetMeta[] = [
  { id: 'none', name: 'Sem Pet', sub: 'APENAS BONECA', color: '#64748B' },
  { id: 'capybara', name: 'Capivara Mini', sub: 'COM TANGERINA', color: '#C68B59' },
  { id: 'dragon', name: 'Dragãozinho', sub: 'ASAS DE PAPEL', color: '#10B981' },
  { id: 'unicorn', name: 'Unicórnio Mini', sub: 'CRINA ARCO-ÍRIS', color: '#F9A8D4' },
  { id: 'kitty', name: 'Gatinho Origami', sub: 'DOBRADURA', color: '#FDE68A' },
  { id: 'dachshund', name: 'Cachorro Salsicha', sub: 'COLEIRA CORAÇÃO', color: '#9A5B32' },
  { id: 'fox', name: 'Raposinha', sub: 'CAUDA FELPUDA', color: '#F97316' },
  { id: 'axolotl', name: 'Axolote Rosa', sub: 'GUELRAS FOFO', color: '#FB7185' },
  { id: 'bunny', name: 'Coelhinho', sub: 'CENOURA NA MÃO', color: '#F8FAFC' },
  { id: 'panda', name: 'Pandinha', sub: 'SEGURANDO BAMBU', color: '#E2E8F0' },
  { id: 'owl', name: 'Corujinha', sub: 'ÓCULOS RETRÔ', color: '#A78BFA' },
  { id: 'frog', name: 'Sapinho Rei', sub: 'COROA DOURADA', color: '#4ADE80' },
  { id: 'penguin', name: 'Pinguim Cachecol', sub: 'LAÇO INVERNO', color: '#334155' },
];

const petCache = new Map<string, HTMLCanvasElement>();

export function getPetSprite(id: PetId): HTMLCanvasElement | null {
  if (id === 'none') return null;
  const cached = petCache.get(id);
  if (cached) return cached;

  const w = 280;
  const h = 280;
  const c = createCanvas(w, h);
  const x = c.getContext('2d')!;
  x.translate(w / 2, h / 2 + 24);
  setSeed(id.length * 131 + id.charCodeAt(0) * 19);

  const drawCutout = (drawBody: () => void, outline = 12) => {
    const tmp = createCanvas(w, h);
    const tx = tmp.getContext('2d')!;
    tx.translate(w / 2, h / 2 + 24);
    drawBody.call(null);
    // Re-draw onto tmp using x? Simpler: draw directly on tmp by passing tx, wait we'll draw onto x directly then apply sticker border via offscreen!
    void outline;
  };
  void drawCutout;

  const drawPetContent = (ctx: CanvasRenderingContext2D) => {
    const eyes = (ex = 22, ey = -18) => {
      ctx.fillStyle = '#1E1410';
      ctx.beginPath();
      ctx.arc(-ex, ey, 6.5, 0, TAU);
      ctx.arc(ex, ey, 6.5, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-ex - 2, ey - 2, 2.5, 0, TAU);
      ctx.arc(ex - 2, ey - 2, 2.5, 0, TAU);
      ctx.fill();
    };

    if (id === 'capybara') {
      blob(ctx, ellPts(0, 26, 62, 48, 20), { color: '#C68B59', lw: 4.5 });
      blob(ctx, ellPts(0, -24, 50, 38, 18), { color: '#D49A6A', lw: 4.5 });
      blob(ctx, ellPts(-32, -56, 12, 12, 12), { color: '#9A6338', lw: 3 });
      blob(ctx, ellPts(32, -56, 12, 12, 12), { color: '#9A6338', lw: 3 });
      blob(ctx, ellPts(0, -14, 24, 14, 14), { color: '#A67248', lw: 3 });
      // Tangerine on head!
      blob(ctx, ellPts(0, -68, 17, 15, 14), { color: '#F97316', lw: 3 });
      blob(ctx, ellPts(5, -83, 8, 4, 10), { color: '#22C55E', lw: 2 });
      eyes(20, -32);
    } else if (id === 'dragon') {
      // Wings
      blob(ctx, [[-40, -10], [-95, -55], [-85, 10], [-45, 25]], { color: '#FBBF24', lw: 3.5 });
      blob(ctx, [[40, -10], [95, -55], [85, 10], [45, 25]], { color: '#FBBF24', lw: 3.5 });
      blob(ctx, ellPts(0, 25, 52, 46, 18), { color: '#10B981', lw: 4.5 });
      blob(ctx, ellPts(0, 32, 30, 30, 14), { color: '#A7F3D0', lw: 3 });
      blob(ctx, ellPts(0, -28, 44, 38, 18), { color: '#10B981', lw: 4.5 });
      blob(ctx, [[-24, -60], [-36, -86], [-10, -68]], { color: '#FDE047', lw: 3 });
      blob(ctx, [[24, -60], [36, -86], [10, -68]], { color: '#FDE047', lw: 3 });
      eyes(18, -32);
    } else if (id === 'unicorn') {
      blob(ctx, ellPts(0, 28, 54, 44, 18), { color: '#FFFFFF', lw: 4.5 });
      blob(ctx, ellPts(0, -26, 42, 38, 18), { color: '#FFFFFF', lw: 4.5 });
      blob(ctx, [[-10, -60], [0, -105], [10, -60]], { color: '#FACC15', lw: 3.5 });
      pompon(ctx, -26, -54, 14, '#F472B6');
      pompon(ctx, 26, -52, 14, '#38BDF8');
      pompon(ctx, 48, 34, 16, '#A78BFA');
      eyes(16, -28);
    } else if (id === 'kitty') {
      blob(ctx, [[-44, 70], [44, 70], [56, 10], [-56, 10]], { color: '#FDE68A', lw: 4.5, kind: 'weave' });
      blob(ctx, [[-50, -56], [-32, -88], [-12, -58], [12, -58], [32, -88], [50, -56], [54, -4], [-54, -4]], {
        color: '#FEF3C7',
        lw: 4.5,
      });
      eyes(20, -28);
      ctx.strokeStyle = '#FB7185';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -14, 6, 0, Math.PI);
      ctx.stroke();
    } else if (id === 'dachshund') {
      blob(ctx, ellPts(10, 34, 72, 32, 20), { color: '#9A5B32', lw: 4.5 });
      blob(ctx, ellPts(-36, -16, 40, 36, 18), { color: '#B46B3C', lw: 4.5 });
      blob(ctx, ellPts(-62, -4, 16, 30, 14), { color: '#783F1D', lw: 3.5 });
      blob(ctx, ellPts(-12, -4, 16, 30, 14), { color: '#783F1D', lw: 3.5 });
      blob(ctx, ellPts(-26, 20, 26, 8, 12), { color: '#E11D48', lw: 3 });
      ctx.fillStyle = '#1E1410';
      ctx.beginPath();
      ctx.arc(-50, -24, 5.5, 0, TAU);
      ctx.arc(-22, -24, 5.5, 0, TAU);
      ctx.fill();
    } else if (id === 'fox') {
      blob(ctx, [[30, 34], [95, -6], [85, 48], [32, 58]], { color: '#F97316', lw: 4 });
      blob(ctx, [[72, 0], [95, -6], [90, 24]], { color: '#FFFBEB', lw: 3 });
      blob(ctx, ellPts(0, 30, 46, 42, 18), { color: '#F97316', lw: 4.5 });
      blob(ctx, [[-44, -64], [-34, -96], [-10, -64], [10, -64], [34, -96], [44, -64], [48, -6], [-48, -6]], {
        color: '#FB923C',
        lw: 4.5,
      });
      blob(ctx, ellPts(0, -8, 30, 16, 14), { color: '#FFFBEB', lw: 3 });
      eyes(18, -28);
    } else if (id === 'axolotl') {
      [-1, 1].forEach((s) => {
        for (let k = -1; k <= 1; k++) {
          blob(ctx, ellPts(s * 54, -22 + k * 14, 16, 7, 10), { color: '#E11D48', lw: 3 });
        }
      });
      blob(ctx, ellPts(0, 28, 46, 42, 18), { color: '#FDA4AF', lw: 4.5 });
      blob(ctx, ellPts(0, -22, 46, 36, 18), { color: '#FBCFE8', lw: 4.5 });
      eyes(18, -24);
    } else if (id === 'bunny') {
      blob(ctx, ellPts(-20, -76, 14, 38, 14), { color: '#FFFFFF', lw: 4 });
      blob(ctx, ellPts(20, -76, 14, 38, 14), { color: '#FFFFFF', lw: 4 });
      blob(ctx, ellPts(0, 26, 48, 44, 18), { color: '#FFFFFF', lw: 4.5 });
      blob(ctx, ellPts(0, -24, 44, 36, 18), { color: '#FFFFFF', lw: 4.5 });
      blob(ctx, [[26, 12], [58, 22], [44, 52]], { color: '#F97316', lw: 3 });
      eyes(18, -26);
    } else if (id === 'panda') {
      blob(ctx, ellPts(-34, -56, 15, 15, 12), { color: '#1E293B', lw: 3.5 });
      blob(ctx, ellPts(34, -56, 15, 15, 12), { color: '#1E293B', lw: 3.5 });
      blob(ctx, ellPts(0, 28, 52, 44, 18), { color: '#FFFFFF', lw: 4.5 });
      blob(ctx, ellPts(0, -24, 46, 38, 18), { color: '#FFFFFF', lw: 4.5 });
      blob(ctx, ellPts(-18, -24, 14, 16, 12), { color: '#1E293B', lw: 2 });
      blob(ctx, ellPts(18, -24, 14, 16, 12), { color: '#1E293B', lw: 2 });
      blob(ctx, [[34, -10], [46, -10], [46, 56], [34, 56]], { color: '#22C55E', lw: 3 });
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-18, -26, 4, 0, TAU);
      ctx.arc(18, -26, 4, 0, TAU);
      ctx.fill();
    } else if (id === 'owl') {
      blob(ctx, ellPts(0, 12, 54, 56, 20), { color: '#A78BFA', lw: 4.5 });
      blob(ctx, ellPts(0, 26, 34, 32, 16), { color: '#EDE9FE', lw: 3 });
      blob(ctx, ellPts(-20, -18, 18, 18, 14), { color: '#FFFFFF', lw: 3.5 });
      blob(ctx, ellPts(20, -18, 18, 18, 14), { color: '#FFFFFF', lw: 3.5 });
      blob(ctx, [[-8, -6], [8, -6], [0, 8]], { color: '#F59E0B', lw: 3 });
      eyes(20, -18);
    } else if (id === 'frog') {
      blob(ctx, ellPts(0, 24, 54, 42, 18), { color: '#4ADE80', lw: 4.5 });
      blob(ctx, ellPts(0, -16, 52, 34, 18), { color: '#86EFAC', lw: 4.5 });
      blob(ctx, ellPts(-26, -46, 16, 16, 12), { color: '#FFFFFF', lw: 3.5 });
      blob(ctx, ellPts(26, -46, 16, 16, 12), { color: '#FFFFFF', lw: 3.5 });
      blob(ctx, [[-16, -54], [-10, -76], [0, -62], [10, -76], [16, -54]], { color: '#FACC15', lw: 3 });
      eyes(26, -46);
    } else if (id === 'penguin') {
      blob(ctx, ellPts(0, 16, 52, 58, 20), { color: '#334155', lw: 4.5 });
      blob(ctx, ellPts(0, 24, 34, 40, 16), { color: '#FFFFFF', lw: 3 });
      blob(ctx, [[-34, -4], [34, -4], [30, 12], [-30, 12]], { color: '#EF4444', lw: 3 });
      blob(ctx, [[-10, -14], [10, -14], [0, -2]], { color: '#F59E0B', lw: 3 });
      eyes(18, -26);
    }
  };

  const raw = createCanvas(w, h);
  const rx = raw.getContext('2d')!;
  rx.translate(w / 2, h / 2 + 24);
  drawPetContent(rx);

  // White paper sticker outline!
  const mask = createCanvas(w, h);
  const mx = mask.getContext('2d')!;
  mx.drawImage(raw, 0, 0);
  mx.globalCompositeOperation = 'source-in';
  mx.fillStyle = '#FFFFFF';
  mx.fillRect(0, 0, w, h);

  const out = createCanvas(w, h);
  const ox = out.getContext('2d')!;
  ox.save();
  ox.shadowColor = 'rgba(40,20,10,0.35)';
  ox.shadowBlur = 12;
  ox.shadowOffsetY = 6;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    ox.drawImage(mask, Math.cos(a) * 9, Math.sin(a) * 9);
  }
  ox.restore();
  ox.drawImage(raw, 0, 0);

  petCache.set(id, out);
  return out;
}

export function registerExtraWardrobe(
  PIECES: Record<string, CrochetPiece>,
  makeSprite: (
    bounds: [number, number, number, number],
    draw: (ctx: CanvasRenderingContext2D) => void
  ) => SpriteAsset,
  hairHorseshoe: (cfg: {
    rx: number;
    ry: number;
    right: Pt[];
    hemR: Pt[];
    a0: number;
    a1: number;
    hemL: Pt[];
    left: Pt[];
  }) => Pt[],
  hairStrands: (x: CanvasRenderingContext2D, path: Path2D, color: string, amp: number) => void
) {
  const def = (
    id: string,
    cat: CrochetPiece['cat'],
    name: string,
    sub: string,
    color: string,
    mounts: CrochetPiece['mounts']
  ) => {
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
  };

  // ============================================================================
  // +20 CABELOS
  // ============================================================================
  const hairDefs: Array<{
    id: string;
    name: string;
    sub: string;
    color: string;
    style:
      | 'afro'
      | 'dreads'
      | 'galaxy'
      | 'cotton_candy'
      | 'fire'
      | 'ice'
      | 'pigtails'
      | 'braids'
      | 'bob'
      | 'mermaid'
      | 'split'
      | 'rainbow'
      | 'clouds'
      | 'goth'
      | 'ponytail'
      | 'spacebuns'
      | 'princess'
      | 'pixie'
      | 'crown'
      | 'caramel';
  }> = [
    { id: 'hair_blackpower', name: 'Black Power', sub: 'VOLUME AFRO', color: '#3B2314', style: 'afro' },
    { id: 'hair_dreads', name: 'Dreads Coloridos', sub: 'FITAS & CONTAS', color: '#4A2C1D', style: 'dreads' },
    { id: 'hair_galaxy', name: 'Cabelo Galáxia', sub: 'ESTRELAS CÓSMICAS', color: '#4C1D95', style: 'galaxy' },
    { id: 'hair_cotton_candy', name: 'Algodão-Doce', sub: 'ROSA & AZUL', color: '#F9A8D4', style: 'cotton_candy' },
    { id: 'hair_fire', name: 'Cabelo de Fogo', sub: 'CHAMAS DE LÃ', color: '#EA580C', style: 'fire' },
    { id: 'hair_ice', name: 'Cabelo de Gelo', sub: 'CRISTAL GLACIAL', color: '#67E8F9', style: 'ice' },
    { id: 'hair_pigtails', name: 'Maria-Chiquinha', sub: 'LACINHOS FOFOS', color: '#854D0E', style: 'pigtails' },
    { id: 'hair_braids', name: 'Trança Dupla', sub: 'COM FITAS', color: '#A16207', style: 'braids' },
    { id: 'hair_bob', name: 'Bob Chanel', sub: 'CORTE RETO CHIC', color: '#1E293B', style: 'bob' },
    { id: 'hair_mermaid', name: 'Ondas Sereia', sub: 'TURQUESA LONGO', color: '#0D9488', style: 'mermaid' },
    { id: 'hair_kpop_split', name: 'K-Pop Bicolor', sub: 'ROSA + PRETO', color: '#EC4899', style: 'split' },
    { id: 'hair_rainbow', name: 'Cabelo Arco-Íris', sub: 'SETE CORES', color: '#F43F5E', style: 'rainbow' },
    { id: 'hair_cloud_curls', name: 'Nuvem Cacheada', sub: 'CACHOS FOFOS', color: '#F1F5F9', style: 'clouds' },
    { id: 'hair_goth', name: 'Franja Gótica', sub: 'MECHAS ROXAS', color: '#18181B', style: 'goth' },
    { id: 'hair_ponytail', name: 'Rabo Alto Pop', sub: 'ELÁSTICO ESTRELA', color: '#92400E', style: 'ponytail' },
    { id: 'hair_spacebuns', name: 'Coques Espaciais', sub: 'DUPLO COQUE', color: '#A855F7', style: 'spacebuns' },
    { id: 'hair_princess', name: 'Cachos Princesa', sub: 'DOURADO REAL', color: '#EAB308', style: 'princess' },
    { id: 'hair_pixie', name: 'Pixie Neon', sub: 'CURTO MODERNO', color: '#22C55E', style: 'pixie' },
    { id: 'hair_crownbraid', name: 'Trança Coroa', sub: 'FLORES NO TOPO', color: '#B45309', style: 'crown' },
    { id: 'hair_caramel', name: 'Ondas Caramelo', sub: 'BRILHO SUAVE', color: '#C2783C', style: 'caramel' },
  ];

  hairDefs.forEach((h) => {
    def(h.id, 'hair', h.name, h.sub, h.color, [
      { key: 'back', part: 'head', layer: 1 },
      { key: 'front', part: 'head', layer: 5 },
    ]);
  });

  // ============================================================================
  // +16 TOPS / VESTIDOS (+15 BOTTOMS = +31 ROUPAS!)
  // ============================================================================
  const topDefs: Array<{
    id: string;
    name: string;
    sub: string;
    color: string;
    kind: string;
    hasSleeves?: boolean;
  }> = [
    { id: 'top_kimono', name: 'Quimono Sakura', sub: 'FAIXA OBI', color: '#FB7185', kind: 'kimono', hasSleeves: true },
    { id: 'top_hanbok', name: 'Hanbok Coreano', sub: 'JEOGORI BORDADO', color: '#FDE047', kind: 'hanbok', hasSleeves: true },
    { id: 'top_baiana', name: 'Bata de Baiana', sub: 'RENDA & FITAS', color: '#FFFFFF', kind: 'baiana', hasSleeves: true },
    { id: 'top_junina', name: 'Blusa Festa Junina', sub: 'XADREZ & RETALHOS', color: '#EF4444', kind: 'junina', hasSleeves: true },
    { id: 'top_astronaut', name: 'Traje Astronauta', sub: 'PATCH ESPACIAL', color: '#F8FAFC', kind: 'astronaut', hasSleeves: true },
    { id: 'top_knight', name: 'Armadura Cavaleira', sub: 'BRASÃO DOURADO', color: '#94A3B8', kind: 'knight', hasSleeves: true },
    { id: 'top_newspaper', name: 'Top Papel Jornal', sub: 'KIRIGAMI PURO', color: '#E5E7EB', kind: 'newspaper', hasSleeves: false },
    { id: 'top_school', name: 'Uniforme Kawaii', sub: 'LAÇO MARINHEIRO', color: '#1D4ED8', kind: 'school', hasSleeves: true },
    { id: 'top_mermaid', name: 'Top Sereia Concha', sub: 'ESCAMAS BRILHO', color: '#A855F7', kind: 'mermaid', hasSleeves: false },
    { id: 'top_ballet', name: 'Collant Bailarina', sub: 'FITAS DE CETIM', color: '#F9A8D4', kind: 'ballet', hasSleeves: false },
    { id: 'top_fairy', name: 'Top Fada Folhas', sub: 'FLORES DO BOSQUE', color: '#22C55E', kind: 'fairy', hasSleeves: false },
    { id: 'top_rockstar', name: 'Jaqueta Rockstar', sub: 'TACHAS PRATA', color: '#1E293B', kind: 'rockstar', hasSleeves: true },
    { id: 'top_pajama', name: 'Pijaminha Nuvem', sub: 'ESTAMPA ESTRELAS', color: '#7DD3FC', kind: 'pajama', hasSleeves: true },
    { id: 'top_baker', name: 'Avental Padeirinha', sub: 'BOLINHAS DOCES', color: '#FDBA74', kind: 'baker', hasSleeves: true },
    { id: 'top_magician', name: 'Fraque Mágica', sub: 'GRAVATA BORBOLETA', color: '#6D28D9', kind: 'magician', hasSleeves: true },
    { id: 'top_ninja', name: 'Traje Ninja', sub: 'FAIXA VERMELHA', color: '#27272A', kind: 'ninja', hasSleeves: true },
  ];

  topDefs.forEach((t) => {
    const mounts: CrochetPiece['mounts'] = [{ key: 'body', part: 'root', layer: 4 }];
    if (t.hasSleeves) {
      mounts.push(
        { key: 'sleeve', part: 'armL', layer: 4, mirror: true },
        { key: 'sleeve', part: 'armR', layer: 4 }
      );
    }
    def(t.id, 'top', t.name, t.sub, t.color, mounts);
  });

  const botDefs: Array<{
    id: string;
    name: string;
    sub: string;
    color: string;
    kind: string;
    isPants?: boolean;
  }> = [
    { id: 'bot_kimono', name: 'Saia Quimono', sub: 'DOBRAS TRADICIONAIS', color: '#E11D48', kind: 'kimono' },
    { id: 'bot_hanbok', name: 'Saia Chima Hanbok', sub: 'RODADA SEDA', color: '#EC4899', kind: 'hanbok' },
    { id: 'bot_baiana', name: 'Saia Rodada Baiana', sub: 'CAMADAS DE RENDA', color: '#F8FAFC', kind: 'baiana' },
    { id: 'bot_junina', name: 'Saia Festa Junina', sub: 'RETALHOS & LAÇOS', color: '#F59E0B', kind: 'junina' },
    { id: 'bot_astronaut', name: 'Calça Astronauta', sub: 'FAIXAS ESPACIAIS', color: '#E2E8F0', kind: 'astronaut', isPants: true },
    { id: 'bot_knight', name: 'Saia & Grevas', sub: 'TÚNICA MEDIEVAL', color: '#64748B', kind: 'knight' },
    { id: 'bot_newspaper', name: 'Saia Papel Jornal', sub: 'ORIGAMI KIRIGAMI', color: '#D1D5DB', kind: 'newspaper' },
    { id: 'bot_pleated', name: 'Saia Plissada', sub: 'ESCOLAR KAWAII', color: '#2563EB', kind: 'pleated' },
    { id: 'bot_tutu', name: 'Tutu Bailarina', sub: 'TULE & BRILHOS', color: '#FBCFE8', kind: 'tutu' },
    { id: 'bot_mermaid_tail', name: 'Saia Cauda Sereia', sub: 'ESCAMAS TURQUESA', color: '#14B8A6', kind: 'mermaid' },
    { id: 'bot_galaxy', name: 'Calça Galáxia', sub: 'NEBULOSA ESTELAR', color: '#312E81', kind: 'galaxy', isPants: true },
    { id: 'bot_cargo', name: 'Calça Cargo Pop', sub: 'BOLSOS & CORRENTES', color: '#4D7C0F', kind: 'cargo', isPants: true },
    { id: 'bot_rainbow', name: 'Saia Arco-Íris', sub: 'CAMADAS COLORIDAS', color: '#F43F5E', kind: 'rainbow' },
    { id: 'bot_shorts_beach', name: 'Shorts Verão', sub: 'ESTAMPADO TROPICAL', color: '#38BDF8', kind: 'beach' },
    { id: 'bot_ninja', name: 'Calça Ninja', sub: 'ATADURAS NO TORNOZELO', color: '#18181B', kind: 'ninja', isPants: true },
  ];

  botDefs.forEach((b) => {
    const mounts: CrochetPiece['mounts'] = b.isPants
      ? [
          { key: 'main', part: 'root', layer: 3 },
          { key: 'leg', part: 'legL', layer: 3, mirror: true },
          { key: 'leg', part: 'legR', layer: 3 },
        ]
      : [{ key: 'main', part: 'root', layer: 3 }];
    def(b.id, 'bottom', b.name, b.sub, b.color, mounts);
  });

  // ============================================================================
  // +14 SAPATOS
  // ============================================================================
  const shoeDefs: Array<{ id: string; name: string; sub: string; color: string; style: string }> = [
    { id: 'shoe_neon_sneaker', name: 'Tênis Neon', sub: 'CADARÇO BRILHANTE', color: '#22D3EE', style: 'sneaker' },
    { id: 'shoe_ballet', name: 'Sapatilha Balé', sub: 'FITAS NO TORNOZELO', color: '#F9A8D4', style: 'ballet' },
    { id: 'shoe_astro', name: 'Bota Astronauta', sub: 'SOLA ESPACIAL', color: '#F1F5F9', style: 'tall' },
    { id: 'shoe_clog', name: 'Tamanco Geta', sub: 'MADEIRA JAPONESA', color: '#B45309', style: 'clog' },
    { id: 'shoe_gladiator', name: 'Sandália Dourada', sub: 'TIRAS CRUZADAS', color: '#EAB308', style: 'sandal' },
    { id: 'shoe_roller', name: 'Patins Retrô', sub: 'RODINHAS COLORIDAS', color: '#EC4899', style: 'roller' },
    { id: 'shoe_knight', name: 'Bota Cavaleira', sub: 'AÇO POLIDO', color: '#64748B', style: 'tall' },
    { id: 'shoe_cloud', name: 'Chinelo Nuvem', sub: 'PELÚCIA MACIA', color: '#E0F2FE', style: 'cloud' },
    { id: 'shoe_maryjane', name: 'Boneca Verniz', sub: 'FIVELA CORAÇÃO', color: '#DC2626', style: 'flat' },
    { id: 'shoe_wing', name: 'Tênis com Asas', sub: 'ESTILO HERÓI', color: '#FACC15', style: 'wing' },
    { id: 'shoe_galaxy', name: 'Bota Galáxia', sub: 'ESTRELAS ROXAS', color: '#4C1D95', style: 'tall' },
    { id: 'shoe_crystal', name: 'Sapatilha Cristal', sub: 'BRILHO DE GÊLO', color: '#A5F3FC', style: 'flat' },
    { id: 'shoe_junina', name: 'Botinha Junina', sub: 'LAÇO XADREZ', color: '#92400E', style: 'ankle' },
    { id: 'shoe_rain', name: 'Galocha Amarela', sub: 'DIA DE CHUVA', color: '#FBBF24', style: 'tall' },
  ];
  shoeDefs.forEach((s) =>
    def(s.id, 'shoes', s.name, s.sub, s.color, [{ key: 'main', part: 'leg', layer: 2 }])
  );

  // ============================================================================
  // +24 ACESSÓRIOS
  // ============================================================================
  const accDefs: Array<{
    id: string;
    name: string;
    sub: string;
    color: string;
    part: string;
    layer: number;
    order: number;
    mirrorArm?: boolean;
  }> = [
    { id: 'acc_angel_wings', name: 'Asas de Anjo', sub: 'PENAS DE PAPEL', color: '#FFFFFF', part: 'root', layer: 0.5, order: 1 },
    { id: 'acc_fairy_wings', name: 'Asas de Fada', sub: 'BRILHO TRANSLÚCIDO', color: '#A7F3D0', part: 'root', layer: 0.5, order: 2 },
    { id: 'acc_lightstick', name: 'Lightstick K-Pop', sub: 'ESTRELA LUMINOSA', color: '#F472B6', part: 'armR', layer: 6, order: 10 },
    { id: 'acc_mic', name: 'Microfone Pop', sub: 'SHOW NO PALCO', color: '#C084FC', part: 'armL', layer: 6, order: 11 },
    { id: 'acc_mermaid_fin', name: 'Cauda de Sereia', sub: 'BARBATANA TURQUESA', color: '#06B6D4', part: 'root', layer: 3.5, order: 1 },
    { id: 'acc_crown', name: 'Coroa Real', sub: 'OURO & GEMAS', color: '#FACC15', part: 'head', layer: 6, order: 12 },
    { id: 'acc_catears', name: 'Tiara Gatinha', sub: 'ORELHAS COM SINO', color: '#FB7185', part: 'head', layer: 6, order: 13 },
    { id: 'acc_headphones', name: 'Fone Gamer', sub: 'ORELHAS RGB', color: '#38BDF8', part: 'head', layer: 6, order: 14 },
    { id: 'acc_wand', name: 'Varinha Mágica', sub: 'ESTRELA CADENTE', color: '#FDE047', part: 'armR', layer: 6, order: 15 },
    { id: 'acc_parasol', name: 'Sombrinha Papel', sub: 'ORIGAMI ORIENTAL', color: '#F43F5E', part: 'armL', layer: 6, order: 16 },
    { id: 'acc_bear_pack', name: 'Mochila Ursinho', sub: 'ALÇAS FOFAS', color: '#D97706', part: 'root', layer: 0.4, order: 3 },
    { id: 'acc_guitar', name: 'Guitarra Papel', sub: 'ESTRELA DO ROCK', color: '#EF4444', part: 'root', layer: 6, order: 17 },
    { id: 'acc_sword', name: 'Espada Cavaleira', sub: 'PUNHO DOURADO', color: '#CBD5E1', part: 'armR', layer: 6, order: 18 },
    { id: 'acc_astro_helmet', name: 'Capacete Espacial', sub: 'VISOR TRANSPARENTE', color: '#E2E8F0', part: 'head', layer: 6, order: 19 },
    { id: 'acc_giant_bow', name: 'Laço Gigante', sub: 'COSTAS OU CABEÇA', color: '#E11D48', part: 'head', layer: 6, order: 20 },
    { id: 'acc_heart_glasses', name: 'Óculos Coração', sub: 'LENTES ROSA', color: '#EC4899', part: 'head', layer: 6, order: 21 },
    { id: 'acc_star_glasses', name: 'Óculos Estrela', sub: 'ESTILO POPSTAR', color: '#FACC15', part: 'head', layer: 6, order: 22 },
    { id: 'acc_hero_cape', name: 'Capa de Heroína', sub: 'ESVOAÇANTE', color: '#DC2626', part: 'root', layer: 0.3, order: 4 },
    { id: 'acc_witch_hat', name: 'Chapéu de Bruxa', sub: 'ESTRELA & FIVELA', color: '#6D28D9', part: 'head', layer: 6, order: 23 },
    { id: 'acc_straw_hat', name: 'Chapéu Junino', sub: 'PALHA TRANÇADA', color: '#FCD34D', part: 'head', layer: 6, order: 24 },
    { id: 'acc_hand_fan', name: 'Leque Japonês', sub: 'FLORES DE CEREJEIRA', color: '#FB7185', part: 'armL', layer: 6, order: 25 },
    { id: 'acc_camera', name: 'Câmera Retrô', sub: 'NO PESCOÇO', color: '#38BDF8', part: 'root', layer: 6, order: 26 },
    { id: 'acc_star_balloon', name: 'Balão Estrela', sub: 'FLUTUANTE', color: '#FBBF24', part: 'armL', layer: 6, order: 27 },
    { id: 'acc_unicorn_horn', name: 'Tiara Unicórnio', sub: 'CHIFRE + FLORES', color: '#F9A8D4', part: 'head', layer: 6, order: 28 },
  ];
  accDefs.forEach((a) =>
    def(a.id, 'acc', a.name, a.sub, a.color, [
      { key: 'main', part: a.part, layer: a.layer, order: a.order },
    ])
  );

  // ============================================================================
  // BUILD ALL EXTRA SPRITES PROCEDURALLY
  // ============================================================================
  return function buildExtraSprites() {
    setSeed(334455);

    // 1) +20 HAIRS
    hairDefs.forEach((h) => {
      const p = PIECES[h.id];
      const c = h.color;

      p.spr.back = makeSprite([-290, -340, 290, 320], (x) => {
        if (h.style === 'afro') {
          for (let i = 0; i < 16; i++) {
            const a = Math.PI * 0.8 + (i / 15) * Math.PI * 1.4;
            const px = Math.cos(a) * 205;
            const py = Math.sin(a) * 195 - 38;
            blob(x, ellPts(px, py, 74, 74, 14, 0.08), { color: c, lw: 4, sb: 12, sy: 6 });
          }
          blob(x, ellPts(0, -52, 224, 210, 24, 0.05), { color: c, lw: 5, sb: 22, sy: 10 });
          return;
        }
        if (h.style === 'clouds') {
          const cols = ['#F8FAFC', '#E0F2FE', '#FCE7F3'];
          for (let i = 0; i < 14; i++) {
            const a = Math.PI * 0.85 + (i / 13) * Math.PI * 1.3;
            blob(x, ellPts(Math.cos(a) * 192, Math.sin(a) * 185 - 20, 68, 66, 14), {
              color: cols[i % 3],
              lw: 4,
              sb: 12,
              sy: 6,
            });
          }
          return;
        }
        if (h.style === 'dreads') {
          const cols = ['#EF4444', '#F59E0B', '#10B981', '#3B82F6', '#A855F7'];
          for (let k = -4; k <= 4; k++) {
            const dc = k % 2 === 0 ? c : cols[Math.abs(k) % cols.length];
            const px = k * 48;
            blob(
              x,
              [
                [px - 18, -160],
                [px + 18, -160],
                [px + 20, 240],
                [px - 20, 240],
              ],
              { color: dc, lw: 4, sb: 12, sy: 6, kind: 'dc' }
            );
            woodButton(x, px, 180 + (Math.abs(k) % 2) * 24, 10, cols[(Math.abs(k) + 2) % cols.length]);
          }
          return;
        }
        if (h.style === 'pigtails' || h.style === 'braids' || h.style === 'spacebuns') {
          const pts = hairHorseshoe({
            rx: 196,
            ry: 204,
            right: [[202, 48], [194, 110]],
            hemR: [[176, 146], [148, 118], [116, 134]],
            a0: 48,
            a1: -228,
            hemL: [[-116, 134], [-148, 118], [-176, 146]],
            left: [[-194, 110], [-202, 48]],
          });
          const path = blob(x, pts, { color: c, lw: 5, sb: 20, sy: 10 });
          hairStrands(x, path, c, 12);
          if (h.style === 'pigtails') {
            [-1, 1].forEach((s) => {
              blob(
                x,
                [
                  [s * 168, -60],
                  [s * 244, 10],
                  [s * 260, 175],
                  [s * 185, 200],
                  [s * 155, 65],
                ],
                { color: shade(c, 0.06), lw: 4.5, sb: 14, sy: 7 }
              );
              pompon(x, s * 182, -58, 22, '#FB7185');
            });
          } else if (h.style === 'braids') {
            [-1, 1].forEach((s) => {
              for (let b = 0; b < 5; b++) {
                blob(x, ellPts(s * 176, -20 + b * 54, 30, 32, 14), {
                  color: shade(c, b % 2 ? 0.08 : -0.05),
                  lw: 4,
                  sb: 8,
                  sy: 4,
                });
              }
              pompon(x, s * 176, 232, 16, '#E11D48');
            });
          } else {
            [-1, 1].forEach((s) => {
              blob(x, ellPts(s * 156, -186, 68, 66, 18), { color: c, lw: 5, sb: 14, sy: 7 });
            });
          }
          return;
        }
        if (h.style === 'ponytail') {
          const pts = hairHorseshoe({
            rx: 196,
            ry: 204,
            right: [[202, 48], [190, 108]],
            hemR: [[172, 140], [120, 128]],
            a0: 48,
            a1: -228,
            hemL: [[-120, 128], [-172, 140]],
            left: [[-190, 108], [-202, 48]],
          });
          blob(x, pts, { color: c, lw: 5, sb: 20, sy: 10 });
          blob(
            x,
            [
              [10, -210],
              [140, -260],
              [230, -140],
              [210, 40],
              [145, 20],
              [120, -140],
            ],
            { color: shade(c, 0.08), lw: 4.5, sb: 16, sy: 8 }
          );
          pompon(x, 26, -210, 26, '#FACC15');
          return;
        }

        // Standard long/medium/flame/ice/rainbow/galaxy/split/bob horseshoe back
        const isShort = h.style === 'bob' || h.style === 'pixie';
        const botY = isShort ? 135 : 265;
        const pts = hairHorseshoe({
          rx: h.style === 'fire' ? 222 : 210,
          ry: h.style === 'fire' ? 236 : 214,
          right: [
            [220, 66],
            [isShort ? 210 : 238, isShort ? 105 : 170],
            [210, botY - 35],
          ],
          hemR: [
            [190, botY],
            [155, botY - 26],
            [122, botY - 4],
          ],
          a0: 55,
          a1: -235,
          hemL: [
            [-122, botY - 4],
            [-155, botY - 26],
            [-190, botY],
          ],
          left: [
            [-210, botY - 35],
            [isShort ? -210 : -238, isShort ? 105 : 170],
            [-220, 66],
          ],
        });
        const path = blob(x, pts, { color: c, lw: 5, sb: 22, sy: 11 });

        if (h.style === 'galaxy') {
          x.save();
          x.clip(path);
          const g = x.createLinearGradient(-220, -220, 220, 260);
          g.addColorStop(0, '#312E81');
          g.addColorStop(0.5, '#7E22CE');
          g.addColorStop(1, '#EC4899');
          x.fillStyle = g;
          x.fillRect(-260, -260, 520, 560);
          x.fillStyle = '#FEF08A';
          for (let i = 0; i < 24; i++) {
            x.beginPath();
            x.arc(-180 + ((i * 59) % 360), -180 + ((i * 83) % 420), (i % 3) + 2.5, 0, TAU);
            x.fill();
          }
          x.restore();
        } else if (h.style === 'cotton_candy') {
          x.save();
          x.clip(path);
          const g = x.createLinearGradient(-200, -180, 200, 240);
          g.addColorStop(0, '#F9A8D4');
          g.addColorStop(0.5, '#FDE68A');
          g.addColorStop(1, '#7DD3FC');
          x.fillStyle = g;
          x.fillRect(-260, -260, 520, 560);
          x.restore();
        } else if (h.style === 'fire') {
          x.save();
          x.clip(path);
          const g = x.createLinearGradient(0, -240, 0, 260);
          g.addColorStop(0, '#FACC15');
          g.addColorStop(0.5, '#F97316');
          g.addColorStop(1, '#DC2626');
          x.fillStyle = g;
          x.fillRect(-260, -260, 520, 560);
          x.restore();
        } else if (h.style === 'ice') {
          x.save();
          x.clip(path);
          const g = x.createLinearGradient(0, -240, 0, 260);
          g.addColorStop(0, '#ECFEFF');
          g.addColorStop(0.55, '#67E8F9');
          g.addColorStop(1, '#0284C7');
          x.fillStyle = g;
          x.fillRect(-260, -260, 520, 560);
          x.restore();
        } else if (h.style === 'split') {
          x.save();
          x.clip(path);
          x.fillStyle = '#18181B';
          x.fillRect(0, -260, 280, 560);
          x.restore();
        } else if (h.style === 'rainbow') {
          x.save();
          x.clip(path);
          const cols = ['#EF4444', '#F97316', '#FACC15', '#22C55E', '#3B82F6', '#A855F7'];
          cols.forEach((rc, idx) => {
            x.fillStyle = rc;
            x.fillRect(-250 + idx * 84, -260, 86, 560);
          });
          x.restore();
        } else {
          hairStrands(x, path, c, 15);
        }
        fuzzEdge(x, pts, c, 54);
      });

      p.spr.front = makeSprite([-280, -340, 280, 300], (x) => {
        if (h.style === 'afro') {
          // High crown afro curls framing forehead without covering eyes/brows
          for (let i = -3; i <= 3; i++) {
            const px = i * 48;
            const py = -152 - (3 - Math.abs(i)) * 16;
            blob(x, ellPts(px, py, 44, 38, 12, 0.08), { color: c, lw: 4, sb: 10, sy: 5 });
          }
          return;
        }
        if (h.style === 'clouds') {
          const cols = ['#F8FAFC', '#E0F2FE', '#FCE7F3'];
          for (let i = -3; i <= 3; i++) {
            const px = i * 48;
            const py = -154 - (3 - Math.abs(i)) * 16;
            blob(x, ellPts(px, py, 42, 34, 12, 0.08), {
              color: cols[Math.abs(i) % 3],
              lw: 3.5,
              sb: 8,
              sy: 4,
            });
          }
          return;
        }
        if (h.style === 'dreads') {
          const cols = ['#EF4444', '#F59E0B', '#10B981', '#3B82F6', '#A855F7'];
          // Top forehead dread band + outer side dreads well outside the face
          for (let i = -3; i <= 3; i++) {
            const dc = i % 2 === 0 ? c : cols[Math.abs(i) % cols.length];
            const px = i * 46;
            const py = -154 - (3 - Math.abs(i)) * 14;
            blob(x, ellPts(px, py, 24, 36, 12), { color: dc, lw: 3.5, sb: 8, sy: 4, kind: 'dc' });
          }
          [-1, 1].forEach((sgn) => {
            const px = sgn * 186;
            blob(
              x,
              [
                [px - 16, -96],
                [px + 16, -96],
                [px + 20, 215],
                [px - 20, 215],
              ],
              { color: c, lw: 4, sb: 10, sy: 5, kind: 'dc' }
            );
            woodButton(x, px, 178, 10, cols[sgn > 0 ? 1 : 3]);
          });
          return;
        }

        const fringe: Pt[] = [
          [-178, -94],
          [-156, -158],
          [-80, -202],
          [0, -214],
          [80, -202],
          [156, -158],
          [178, -94],
          [134, -118],
          [74, -98],
          [0, -120],
          [-74, -98],
          [-134, -118],
        ];
        const fp = blob(x, fringe, { color: c, lw: 4.5, sb: 14, sy: 7 });
        if (h.style === 'split') {
          x.save();
          x.clip(fp);
          x.fillStyle = '#18181B';
          x.fillRect(0, -240, 240, 240);
          x.restore();
        } else if (h.style === 'cotton_candy') {
          x.save();
          x.clip(fp);
          x.fillStyle = '#7DD3FC';
          x.fillRect(0, -240, 240, 240);
          x.restore();
        } else if (h.style === 'fire') {
          x.save();
          x.clip(fp);
          x.fillStyle = '#FACC15';
          x.fillRect(-200, -230, 400, 90);
          x.restore();
        } else if (h.style === 'ice') {
          crochetFlower(x, 120, -148, 28, '#ECFEFF', '#38BDF8', 6);
        } else if (h.style === 'crown') {
          crochetFlower(x, -95, -162, 26, '#FDA4AF', '#FDE047', 5);
          crochetFlower(x, 0, -184, 30, '#FEF08A', '#EA580C', 6);
          crochetFlower(x, 95, -162, 26, '#A7F3D0', '#F43F5E', 5);
        } else if (h.style === 'goth') {
          x.save();
          x.clip(fp);
          x.fillStyle = '#A855F7';
          x.fillRect(-140, -180, 44, 96);
          x.fillRect(96, -180, 44, 96);
          x.restore();
        }
        fuzzEdge(x, fringe, c, 28);
      });
    });

    // 2) +16 TOPS
    topDefs.forEach((t) => {
      const p = PIECES[t.id];
      const c = t.color;
      p.spr.body = makeSprite([-200, -390, 200, 120], (x) => {
        const pts: Pt[] = [
          [-118, -334],
          [-140, -262],
          [-118, -170],
          [-116, -90],
          [-132, 12],
          [-128, 56],
          [0, 76],
          [128, 56],
          [132, 12],
          [116, -90],
          [118, -170],
          [140, -262],
          [118, -334],
          [0, -304],
        ];
        const bodyPath = blob(x, pts, {
          color: c,
          lw: 5,
          sb: 20,
          sy: 10,
          kind: t.kind === 'newspaper' ? 'weave' : 'sc',
        });

        x.save();
        x.clip(bodyPath);
        if (t.kind === 'kimono') {
          // Cross-over collar + gold obi belt
          x.strokeStyle = '#FFF1F2';
          x.lineWidth = 22;
          x.beginPath();
          x.moveTo(-78, -330);
          x.lineTo(42, -160);
          x.moveTo(78, -330);
          x.lineTo(-42, -160);
          x.stroke();
          x.fillStyle = '#FACC15';
          x.fillRect(-145, -75, 290, 74);
          crochetFlower(x, -48, -225, 26, '#FFF1F2', '#F43F5E', 5);
        } else if (t.kind === 'hanbok') {
          // Short jeogori bow ribbon
          x.fillStyle = '#EC4899';
          x.fillRect(-145, -78, 290, 40);
          x.strokeStyle = '#FFFFFF';
          x.lineWidth = 14;
          x.beginPath();
          x.moveTo(-55, -328);
          x.lineTo(0, -248);
          x.lineTo(55, -328);
          x.stroke();
          crochetFlower(x, 32, -196, 22, '#EC4899', '#FEF08A', 5);
        } else if (t.kind === 'baiana') {
          // Lace ruffles & colorful ribbons
          x.fillStyle = '#E0F2FE';
          x.fillRect(-145, -340, 290, 82);
          ['#EF4444', '#FACC15', '#22C55E', '#3B82F6'].forEach((rc, i) => {
            x.fillStyle = rc;
            x.fillRect(-135, -30 + i * 18, 270, 9);
          });
        } else if (t.kind === 'junina') {
          // Plaid + colorful patchwork squares
          x.strokeStyle = 'rgba(255, 255, 255, 0.45)';
          x.lineWidth = 8;
          for (let i = -4; i <= 4; i++) {
            x.beginPath();
            x.moveTo(i * 34, -340);
            x.lineTo(i * 34, 80);
            x.stroke();
          }
          x.fillStyle = '#FACC15';
          x.fillRect(-84, -180, 58, 58);
          x.fillStyle = '#3B82F6';
          x.fillRect(30, -120, 56, 56);
        } else if (t.kind === 'astronaut') {
          x.fillStyle = '#334155';
          x.fillRect(-140, -135, 280, 32);
          x.fillStyle = '#EF4444';
          x.fillRect(-140, -320, 280, 26);
          crochetFlower(x, 54, -220, 26, '#38BDF8', '#FACC15', 5);
        } else if (t.kind === 'knight') {
          x.fillStyle = '#CBD5E1';
          x.beginPath();
          x.moveTo(-88, -320);
          x.lineTo(88, -320);
          x.lineTo(68, -70);
          x.lineTo(0, -15);
          x.lineTo(-68, -70);
          x.closePath();
          x.fill();
          x.fillStyle = '#F59E0B';
          x.fillRect(-12, -260, 24, 150);
          x.fillRect(-52, -205, 104, 24);
        } else if (t.kind === 'newspaper') {
          // Newspaper text columns + kirigami paper fold!
          x.fillStyle = '#374151';
          for (let col = -2; col <= 1; col++) {
            const cx = col * 62 + 12;
            x.fillRect(cx, -295, 50, 14);
            for (let ln = 0; ln < 18; ln++) {
              x.fillRect(cx, -268 + ln * 18, 48 - ((ln * 5) % 14), 6);
            }
          }
          x.strokeStyle = '#9CA3AF';
          x.lineWidth = 4;
          x.beginPath();
          x.moveTo(-125, -180);
          x.lineTo(0, -110);
          x.lineTo(125, -180);
          x.stroke();
        } else if (t.kind === 'school') {
          x.fillStyle = '#FFFFFF';
          x.beginPath();
          x.moveTo(-90, -330);
          x.lineTo(0, -210);
          x.lineTo(90, -330);
          x.closePath();
          x.fill();
          pompon(x, 0, -212, 22, '#EF4444');
        } else if (t.kind === 'mermaid') {
          for (let r = 0; r < 5; r++) {
            for (let k = -3; k <= 3; k++) {
              x.strokeStyle = 'rgba(255,255,255,0.6)';
              x.lineWidth = 4;
              x.beginPath();
              x.arc(k * 36 + (r % 2) * 18, -260 + r * 52, 22, 0, Math.PI);
              x.stroke();
            }
          }
        } else if (t.kind === 'rockstar') {
          x.fillStyle = '#EF4444';
          x.fillRect(-14, -330, 28, 410);
          for (let i = 0; i < 4; i++) {
            woodButton(x, -68, -240 + i * 65, 11, '#E2E8F0');
            woodButton(x, 68, -240 + i * 65, 11, '#E2E8F0');
          }
        } else if (t.kind === 'pajama') {
          for (let i = 0; i < 6; i++) {
            crochetFlower(x, -75 + (i % 2) * 130, -240 + Math.floor(i / 2) * 100, 22, '#FEF08A', '#FFFFFF', 5);
          }
        } else if (t.kind === 'baker') {
          x.fillStyle = '#FFFFFF';
          x.fillRect(-84, -240, 168, 320);
          pompon(x, -45, -160, 14, '#EF4444');
          pompon(x, 45, -100, 14, '#EF4444');
        } else if (t.kind === 'magician') {
          x.fillStyle = '#FFFFFF';
          x.beginPath();
          x.moveTo(-48, -330);
          x.lineTo(48, -330);
          x.lineTo(0, -140);
          x.closePath();
          x.fill();
          pompon(x, 0, -280, 18, '#EF4444');
        } else if (t.kind === 'ninja') {
          x.strokeStyle = '#EF4444';
          x.lineWidth = 18;
          x.beginPath();
          x.moveTo(-125, -270);
          x.lineTo(125, -90);
          x.moveTo(125, -270);
          x.lineTo(-125, -90);
          x.stroke();
        }
        x.restore();
        fuzzEdge(x, pts, c, 32);
      });

      if (t.hasSleeves) {
        p.spr.sleeve = makeSprite([-70, -60, 70, 300], (x) => {
          const pts: Pt[] = [
            [-50, -42],
            [50, -42],
            [46, 80],
            [40, 180],
            [36, 248],
            [-36, 248],
            [-40, 180],
            [-46, 80],
          ];
          blob(x, pts, { color: c, lw: 4.5, sb: 14, sy: 7 });
          fuzzEdge(x, pts, c, 18);
        });
      }
    });

    // 3) +15 BOTTOMS
    botDefs.forEach((b) => {
      const p = PIECES[b.id];
      const c = b.color;
      if (b.isPants) {
        p.spr.main = makeSprite([-170, -110, 170, 120], (x) => {
          const pts: Pt[] = [
            [-118, -70],
            [118, -70],
            [126, 20],
            [110, 84],
            [0, 100],
            [-110, 84],
            [-126, 20],
          ];
          blob(x, pts, { color: c, lw: 4.5, sb: 16, sy: 8 });
          woodButton(x, 0, -60, 14, '#FACC15');
        });
        p.spr.leg = makeSprite([-130, -60, 130, 470], (x) => {
          const pts: Pt[] = [
            [-58, -40],
            [58, -40],
            [70, 120],
            [82, 300],
            [92, 420],
            [0, 438],
            [-92, 420],
            [-82, 300],
            [-70, 120],
          ];
          const lp = blob(x, pts, { color: c, lw: 4.5, sb: 16, sy: 8 });
          if (b.kind === 'galaxy') {
            x.save();
            x.clip(lp);
            x.fillStyle = '#FEF08A';
            for (let i = 0; i < 14; i++) {
              x.beginPath();
              x.arc(-50 + ((i * 29) % 100), (i * 47) % 400, (i % 3) + 2, 0, TAU);
              x.fill();
            }
            x.restore();
          } else if (b.kind === 'astronaut') {
            x.fillStyle = '#F97316';
            x.fillRect(-68, 120, 136, 24);
          } else if (b.kind === 'ninja') {
            x.strokeStyle = '#EF4444';
            x.lineWidth = 10;
            x.beginPath();
            x.moveTo(-78, 320);
            x.lineTo(78, 360);
            x.moveTo(78, 320);
            x.lineTo(-78, 360);
            x.stroke();
          }
        });
      } else {
        p.spr.main = makeSprite([-270, -80, 270, 340], (x) => {
          const pts: Pt[] = [
            [-118, -36],
            [118, -36],
            [168, 70],
            [216, 200],
            [228, 266],
            [130, 280],
            [0, 274],
            [-130, 280],
            [-228, 266],
            [-216, 200],
            [-168, 70],
          ];
          const sp = blob(x, pts, {
            color: c,
            lw: 5,
            sb: 22,
            sy: 11,
            kind: b.kind === 'baiana' || b.kind === 'tutu' ? 'lace' : 'sc',
          });
          x.save();
          x.clip(sp);
          if (b.kind === 'newspaper') {
            x.fillStyle = '#374151';
            for (let col = -3; col <= 2; col++) {
              const cx = col * 68;
              x.fillRect(cx, -20, 56, 12);
              for (let ln = 0; ln < 14; ln++) {
                x.fillRect(cx, 2 + ln * 18, 52 - ((ln * 7) % 16), 6);
              }
            }
          } else if (b.kind === 'rainbow') {
            const cols = ['#EF4444', '#F97316', '#FACC15', '#22C55E', '#3B82F6', '#A855F7'];
            cols.forEach((rc, i) => {
              x.fillStyle = rc;
              x.fillRect(-250, -40 + i * 54, 500, 56);
            });
          } else if (b.kind === 'junina') {
            ['#EF4444', '#22C55E', '#3B82F6', '#EC4899'].forEach((rc, i) => {
              x.fillStyle = rc;
              x.fillRect(-180 + i * 95, 40 + (i % 2) * 55, 72, 68);
            });
          } else if (b.kind === 'pleated') {
            x.strokeStyle = 'rgba(15, 23, 42, 0.35)';
            x.lineWidth = 6;
            for (let i = -6; i <= 6; i++) {
              x.beginPath();
              x.moveTo(i * 18, -36);
              x.lineTo(i * 34, 280);
              x.stroke();
            }
          } else if (b.kind === 'mermaid') {
            for (let r = 0; r < 5; r++) {
              for (let k = -4; k <= 4; k++) {
                x.strokeStyle = 'rgba(255,255,255,0.5)';
                x.lineWidth = 4;
                x.beginPath();
                x.arc(k * 42 + (r % 2) * 20, 10 + r * 54, 24, 0, Math.PI);
                x.stroke();
              }
            }
          }
          x.restore();
          picotEdge(
            x,
            [
              [-224, 266],
              [0, 274],
              [224, 266],
            ],
            shade(c, 0.15),
            34,
            9
          );
          fuzzEdge(x, pts, c, 36);
        });
      }
    });

    // 4) +14 SHOES
    shoeDefs.forEach((s) => {
      const p = PIECES[s.id];
      const c = s.color;
      p.spr.main = makeSprite([-90, 240, 120, 510], (x) => {
        const topY = s.style === 'tall' ? 270 : s.style === 'flat' || s.style === 'ballet' ? 395 : 335;
        const pts: Pt[] = [
          [-56, topY],
          [56, topY],
          [60, 392],
          [90, 412],
          [96, 446],
          [70, 472],
          [-48, 472],
          [-62, 436],
        ];
        blob(x, pts, { color: c, lw: 4.5, sb: 14, sy: 7 });
        if (s.style === 'roller') {
          [-30, 12, 54].forEach((wx) => {
            blob(x, ellPts(wx, 486, 17, 17, 14), { color: '#FACC15', lw: 3, sb: 6, sy: 3 });
          });
        } else if (s.style === 'wing') {
          blob(x, [[-56, 360], [-95, 320], [-82, 380], [-52, 395]], { color: '#FFFFFF', lw: 3 });
        } else if (s.style === 'ballet') {
          x.strokeStyle = '#EC4899';
          x.lineWidth = 6;
          x.beginPath();
          x.moveTo(-40, 310);
          x.lineTo(40, 350);
          x.moveTo(40, 310);
          x.lineTo(-40, 350);
          x.stroke();
        } else if (s.style === 'clog') {
          x.fillStyle = '#78350F';
          x.fillRect(-52, 456, 142, 22);
        }
        fuzzEdge(x, pts, c, 20);
      });
    });

    // 5) +24 ACCESSORIES
    accDefs.forEach((a) => {
      const p = PIECES[a.id];
      const c = a.color;
      p.spr.main = makeSprite([-360, -420, 360, 380], (x) => {
        if (a.id === 'acc_angel_wings' || a.id === 'acc_fairy_wings') {
          [-1, 1].forEach((s) => {
            blob(
              x,
              [
                [s * 50, -250],
                [s * 280, -350],
                [s * 320, -180],
                [s * 250, -40],
                [s * 70, -90],
              ],
              { color: c, lw: 5, sb: 18, sy: 9, kind: a.id === 'acc_fairy_wings' ? 'lace' : 'sc' }
            );
          });
        } else if (a.id === 'acc_hero_cape') {
          blob(
            x,
            [
              [-110, -330],
              [110, -330],
              [230, 140],
              [0, 180],
              [-230, 140],
            ],
            { color: c, lw: 5, sb: 20, sy: 10 }
          );
        } else if (a.id === 'acc_lightstick') {
          x.strokeStyle = '#F8FAFC';
          x.lineWidth = 18;
          x.lineCap = 'round';
          x.beginPath();
          x.moveTo(0, 285);
          x.lineTo(65, 165);
          x.stroke();
          blob(x, ellPts(80, 130, 44, 44, 16), { color: '#F472B6', lw: 4 });
          crochetFlower(x, 80, 130, 26, '#FFFFFF', '#FDE047', 5);
        } else if (a.id === 'acc_mic') {
          x.strokeStyle = '#334155';
          x.lineWidth = 14;
          x.lineCap = 'round';
          x.beginPath();
          x.moveTo(0, 285);
          x.lineTo(-55, 175);
          x.stroke();
          blob(x, ellPts(-68, 150, 30, 32, 14), { color: '#C084FC', lw: 4, kind: 'weave' });
        } else if (a.id === 'acc_wand') {
          x.strokeStyle = '#F59E0B';
          x.lineWidth = 12;
          x.beginPath();
          x.moveTo(0, 290);
          x.lineTo(80, 130);
          x.stroke();
          const sp: Pt[] = [];
          for (let i = 0; i < 10; i++) {
            const ag = -Math.PI / 2 + (i / 10) * TAU;
            const r = i % 2 ? 22 : 48;
            sp.push([92 + Math.cos(ag) * r, 108 + Math.sin(ag) * r]);
          }
          blob(x, sp, { color: '#FDE047', lw: 4 });
        } else if (a.id === 'acc_sword') {
          x.fillStyle = '#CBD5E1';
          x.strokeStyle = '#475569';
          x.lineWidth = 4;
          x.beginPath();
          x.moveTo(10, 260);
          x.lineTo(130, 60);
          x.lineTo(148, 35);
          x.lineTo(108, 48);
          x.lineTo(-10, 248);
          x.closePath();
          x.fill();
          x.stroke();
          blob(x, [[-28, 224], [38, 268], [28, 282], [-38, 238]], { color: '#FACC15', lw: 3 });
        } else if (a.id === 'acc_crown') {
          blob(
            x,
            [
              [-90, -155],
              [-110, -245],
              [-45, -195],
              [0, -265],
              [45, -195],
              [110, -245],
              [90, -155],
            ],
            { color: '#FACC15', lw: 5 }
          );
          pompon(x, 0, -190, 14, '#EF4444');
        } else if (a.id === 'acc_witch_hat') {
          blob(x, ellPts(0, -142, 224, 52, 24), { color: '#4C1D95', lw: 5 });
          blob(x, [[-110, -150], [0, -355], [110, -150]], { color: '#6D28D9', lw: 5 });
          blob(x, [[-112, -165], [112, -165], [108, -140], [-108, -140]], { color: '#FACC15', lw: 3 });
        } else if (a.id === 'acc_straw_hat') {
          blob(x, ellPts(0, -142, 232, 54, 24), { color: '#FCD34D', lw: 5, kind: 'weave' });
          blob(x, [[-136, -150], [-105, -245], [105, -245], [136, -150]], { color: '#FBBF24', lw: 5, kind: 'weave' });
          pompon(x, -110, -150, 18, '#EF4444');
          pompon(x, 110, -150, 18, '#22C55E');
        } else if (a.id === 'acc_catears') {
          [-1, 1].forEach((s) => {
            blob(x, [[s * 60, -145], [s * 125, -245], [s * 145, -120]], { color: '#FB7185', lw: 4 });
          });
        } else if (a.id === 'acc_headphones') {
          x.strokeStyle = '#1E293B';
          x.lineWidth = 18;
          x.beginPath();
          x.arc(0, -10, 186, Math.PI * 1.05, Math.PI * 1.95);
          x.stroke();
          blob(x, ellPts(-184, 15, 28, 48, 14), { color: '#38BDF8', lw: 4 });
          blob(x, ellPts(184, 15, 28, 48, 14), { color: '#38BDF8', lw: 4 });
        } else if (a.id === 'acc_heart_glasses' || a.id === 'acc_star_glasses') {
          [-1, 1].forEach((s) => {
            blob(x, ellPts(s * 64, 18, 44, 38, 12), { color: c, lw: 4 });
          });
          x.strokeStyle = '#FFFFFF';
          x.lineWidth = 5;
          x.beginPath();
          x.moveTo(-20, 14);
          x.lineTo(20, 14);
          x.stroke();
        } else if (a.id === 'acc_mermaid_fin') {
          blob(
            x,
            [
              [-80, 120],
              [80, 120],
              [140, 260],
              [0, 220],
              [-140, 260],
            ],
            { color: '#06B6D4', lw: 5 }
          );
        } else if (a.id === 'acc_guitar') {
          x.save();
          x.rotate(-0.4);
          blob(x, ellPts(-10, -120, 68, 86, 18), { color: '#EF4444', lw: 5 });
          blob(x, [[-12, -310], [12, -310], [12, -190], [-12, -190]], { color: '#78350F', lw: 4 });
          x.restore();
        } else if (a.id === 'acc_astro_helmet') {
          x.save();
          x.strokeStyle = '#E2E8F0';
          x.lineWidth = 18;
          x.beginPath();
          x.arc(0, 10, 198, 0, TAU);
          x.stroke();
          x.fillStyle = 'rgba(125, 211, 252, 0.24)';
          x.fill();
          x.restore();
        } else if (a.id === 'acc_unicorn_horn') {
          blob(x, [[-18, -160], [0, -290], [18, -160]], { color: '#FACC15', lw: 4 });
          crochetFlower(x, -45, -160, 24, '#F9A8D4', '#FFFFFF', 5);
          crochetFlower(x, 45, -160, 24, '#7DD3FC', '#FFFFFF', 5);
        } else if (a.id === 'acc_giant_bow') {
          blob(x, [[-10, -190], [-145, -260], [-130, -135]], { color: c, lw: 4 });
          blob(x, [[10, -190], [145, -260], [130, -135]], { color: c, lw: 4 });
          blob(x, ellPts(0, -190, 24, 24, 12), { color: shade(c, 0.2), lw: 4 });
        } else if (a.id === 'acc_camera') {
          blob(x, [[-56, -240], [56, -240], [56, -160], [-56, -160]], { color: c, lw: 4 });
          blob(x, ellPts(0, -200, 24, 24, 14), { color: '#1E293B', lw: 4 });
        } else if (a.id === 'acc_hand_fan') {
          blob(x, [[0, 240], [-115, 130], [-45, 75], [45, 95], [75, 165]], { color: c, lw: 4 });
          crochetFlower(x, -25, 155, 22, '#FFFFFF', '#FACC15', 5);
        } else if (a.id === 'acc_parasol') {
          x.strokeStyle = '#78350F';
          x.lineWidth = 8;
          x.beginPath();
          x.moveTo(0, 280);
          x.lineTo(-90, -20);
          x.stroke();
          blob(x, [[-230, -20], [-90, -140], [60, -20]], { color: c, lw: 5 });
        } else if (a.id === 'acc_star_balloon') {
          x.strokeStyle = '#FFFFFF';
          x.lineWidth = 4;
          x.beginPath();
          x.moveTo(0, 280);
          x.quadraticCurveTo(-50, 120, -80, -30);
          x.stroke();
          const sp: Pt[] = [];
          for (let i = 0; i < 10; i++) {
            const ag = -Math.PI / 2 + (i / 10) * TAU;
            const r = i % 2 ? 32 : 70;
            sp.push([-80 + Math.cos(ag) * r, -75 + Math.sin(ag) * r]);
          }
          blob(x, sp, { color: c, lw: 4 });
        } else {
          // acc_bear_pack
          blob(x, ellPts(0, -190, 118, 124, 18), { color: c, lw: 5 });
          blob(x, ellPts(-88, -295, 36, 36, 14), { color: c, lw: 4 });
          blob(x, ellPts(88, -295, 36, 36, 14), { color: c, lw: 4 });
        }
      });
    });
  };
}
