import {
  DollLook,
  ThumbnailConfig,
  ThumbnailFormat,
  ThumbnailTemplate,
  ThumbnailTheme,
} from './types';
import { renderStaticDressedDoll } from './renderer';
import {
  TAU,
  Y,
  crochetFlower,
  pompon,
  rgba,
  setSeed,
  shade,
  yarnBall,
} from './textures';
import { PIECES } from './dollAndWardrobe';

export const THUMB_PRESETS: Array<{
  id: ThumbnailTemplate;
  label: string;
  headline: string;
  subHeadline: string;
  badgeText: string;
  reactionEmoji: string;
}> = [
  {
    id: 'before_after',
    label: 'Antes vs Depois',
    headline: 'ANTES vs DEPOIS!',
    subHeadline: 'TRANSFORMAÇÃO DE CROCHÊ',
    badgeText: 'INCRÍVEL!',
    reactionEmoji: '😱',
  },
  {
    id: 'mystery_reveal',
    label: 'Look Secreto',
    headline: 'NOVO LOOK SECRETO!',
    subHeadline: 'QUAL ROUPINHA SAIU?',
    badgeText: 'SURPRESA!',
    reactionEmoji: '🎁',
  },
  {
    id: 'vs_battle',
    label: 'Qual é Melhor?',
    headline: 'QUAL FICOU MELHOR?',
    subHeadline: 'ESCOLHA O SEU FAVORITO',
    badgeText: 'DESAFIO!',
    reactionEmoji: '🤔',
  },
  {
    id: 'challenge_pop',
    label: 'Desafio Kids',
    headline: 'VESTINDO A BONECA!',
    subHeadline: 'LOOK PERFEITO EM CROCHÊ',
    badgeText: 'NOVO!',
    reactionEmoji: '🧶',
  },
  {
    id: 'princess_glow',
    label: 'Look Princesa',
    headline: 'LOOK DE PRINCESA!',
    subHeadline: 'CROCHÊ FEITO À MÃO',
    badgeText: 'LINDO!',
    reactionEmoji: '👑',
  },
];

const THEMES: Record<
  ThumbnailTheme,
  { c1: string; c2: string; ray: string; accent: string; badge: string; textGrad: [string, string] }
> = {
  sunny_coral: {
    c1: '#FFF066',
    c2: '#FF5E3A',
    ray: '#FFFFFF',
    accent: '#FFE600',
    badge: '#E11D48',
    textGrad: ['#FFFFFF', '#FFE853'],
  },
  candy_sky: {
    c1: '#7DF9FF',
    c2: '#FF5C8D',
    ray: '#FFFFFF',
    accent: '#FFF04D',
    badge: '#7C3AED',
    textGrad: ['#FFFFFF', '#FFEF8A'],
  },
  atelier_gold: {
    c1: '#FDE68A',
    c2: '#C4623C',
    ray: '#FFF7DF',
    accent: '#FACC15',
    badge: '#0F766E',
    textGrad: ['#FFFBEB', '#FCD34D'],
  },
  berry_magic: {
    c1: '#FF77B7',
    c2: '#6D28D9',
    ray: '#FFF0F7',
    accent: '#FDE047',
    badge: '#EA580C',
    textGrad: ['#FFFFFF', '#FDE047'],
  },
  mint_party: {
    c1: '#A7F3D0',
    c2: '#059669',
    ray: '#FFFFFF',
    accent: '#FACC15',
    badge: '#E11D48',
    textGrad: ['#FFFFFF', '#FEF08A'],
  },
};

export function getThumbDimensions(fmt: ThumbnailFormat) {
  if (fmt === '1920x1080') return { w: 1920, h: 1080 };
  if (fmt === '1080x1920') return { w: 1080, h: 1920 };
  return { w: 1280, h: 720 };
}

function drawStarburst(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
  c1: string,
  c2: string,
  rayColor: string,
  rays = 24
) {
  const maxR = Math.hypot(w, h);
  const bg = ctx.createRadialGradient(cx, cy, maxR * 0.04, cx, cy, maxR * 0.72);
  bg.addColorStop(0, c1);
  bg.addColorStop(1, c2);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < rays; i++) {
    const a0 = (i / rays) * TAU;
    const a1 = a0 + TAU / (rays * 2);
    ctx.fillStyle = rgba(rayColor, i % 2 === 0 ? 0.22 : 0);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a0) * maxR, Math.sin(a0) * maxR);
    ctx.lineTo(Math.cos(a1) * maxR, Math.sin(a1) * maxR);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Comic halftone dots subtly around edges
  ctx.save();
  ctx.fillStyle = rgba('#FFFFFF', 0.14);
  const step = Math.round(Math.max(w, h) / 28);
  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < w; x += step) {
      const dist = Math.hypot(x - cx, y - cy) / (maxR * 0.65);
      const r = Math.max(0, (dist - 0.35) * (step * 0.24));
      if (r > 1.2) {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, TAU);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

function drawCurvedArrow(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  cx: number,
  cy: number,
  x1: number,
  y1: number,
  scale: number
) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const drawStroke = (color: string, width: number) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(cx, cy, x1, y1);
    ctx.stroke();
  };

  // Shadow + white outline + bright red fill
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 18 * scale;
  ctx.shadowOffsetY = 8 * scale;
  drawStroke('#FFFFFF', 36 * scale);
  ctx.restore();
  drawStroke('#1E1410', 26 * scale);
  drawStroke('#FF2E4C', 18 * scale);

  // Arrowhead
  const ang = Math.atan2(y1 - cy, x1 - cx);
  const headLen = 54 * scale;
  ctx.save();
  ctx.translate(x1, y1);
  ctx.rotate(ang);
  const drawHead = (fill: string | null, stroke: string | null, lw: number) => {
    ctx.beginPath();
    ctx.moveTo(headLen * 0.45, 0);
    ctx.lineTo(-headLen * 0.65, -headLen * 0.62);
    ctx.lineTo(-headLen * 0.35, 0);
    ctx.lineTo(-headLen * 0.65, headLen * 0.62);
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw;
      ctx.stroke();
    }
  };
  drawHead('#FFFFFF', '#FFFFFF', 16 * scale);
  drawHead('#1E1410', '#1E1410', 8 * scale);
  drawHead('#FF2E4C', null, 0);
  ctx.restore();
  ctx.restore();
}

function drawComicText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  fontSize: number,
  gradColors: [string, string],
  tilt = -0.04,
  align: CanvasTextAlign = 'left'
) {
  if (!text.trim()) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);

  // Auto-wrap to at most 2 lines for huge readability
  ctx.font = `900 ${fontSize}px "Titan One", "Fredoka", sans-serif`;
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && cur) {
      lines.push(cur);
      cur = w;
    } else {
      cur = test;
    }
  }
  if (cur) lines.push(cur);

  const lineH = fontSize * 1.06;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  lines.forEach((line, idx) => {
    const ly = (idx - (lines.length - 1) / 2) * lineH;
    // Extruded 3D drop shadow
    ctx.fillStyle = '#1E110B';
    for (let d = 1; d <= 10; d++) {
      ctx.fillText(line, d * 1.1, ly + d * 1.3);
    }
    // Thick dark outline
    ctx.strokeStyle = '#22130D';
    ctx.lineWidth = fontSize * 0.22;
    ctx.strokeText(line, 0, ly);
    // Crisp white inner rim
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = fontSize * 0.08;
    ctx.strokeText(line, 0, ly);

    // Bright gradient fill
    const g = ctx.createLinearGradient(0, ly - fontSize * 0.45, 0, ly + fontSize * 0.45);
    g.addColorStop(0, gradColors[0]);
    g.addColorStop(1, gradColors[1]);
    ctx.fillStyle = g;
    ctx.fillText(line, 0, ly);
  });

  ctx.restore();
}

function drawBadgePill(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  bgColor: string,
  scale: number,
  tilt = -0.06
) {
  if (!text.trim()) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.font = `700 ${Math.round(42 * scale)}px "Fredoka", sans-serif`;
  const tw = ctx.measureText(text).width;
  const bw = tw + 66 * scale;
  const bh = 74 * scale;

  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 16 * scale;
  ctx.shadowOffsetY = 7 * scale;

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(-bw / 2 - 6 * scale, -bh / 2 - 6 * scale, bw + 12 * scale, bh + 12 * scale, 22 * scale);
  ctx.fill();

  ctx.shadowColor = 'transparent';
  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 18 * scale);
  ctx.fill();

  ctx.strokeStyle = rgba('#FFFFFF', 0.55);
  ctx.lineWidth = 3 * scale;
  ctx.setLineDash([8 * scale, 6 * scale]);
  ctx.beginPath();
  ctx.roundRect(-bw / 2 + 6 * scale, -bh / 2 + 6 * scale, bw - 12 * scale, bh - 12 * scale, 13 * scale);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, 2 * scale);
  ctx.restore();
}

function drawSparkleStar(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = Math.max(2, r * 0.14);
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.quadraticCurveTo(r * 0.18, -r * 0.18, r, 0);
  ctx.quadraticCurveTo(r * 0.18, r * 0.18, 0, r);
  ctx.quadraticCurveTo(-r * 0.18, r * 0.18, -r, 0);
  ctx.quadraticCurveTo(-r * 0.18, -r * 0.18, 0, -r);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawFloatingWardrobeProps(
  ctx: CanvasRenderingContext2D,
  look: DollLook,
  positions: Array<{ x: number; y: number; s: number; rot: number }>,
  pieceIds: string[]
) {
  pieceIds.forEach((id, i) => {
    const pos = positions[i];
    const p = PIECES[id];
    if (!pos || !p) return;
    const spr = p.spr[p.mounts[0].key];
    if (!spr) return;
    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.rotate(pos.rot);
    // White sticker backing circle
    ctx.shadowColor = 'rgba(0,0,0,0.35)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = 'rgba(255, 249, 236, 0.94)';
    ctx.beginPath();
    ctx.arc(0, 0, 92 * pos.s, 0, TAU);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = shade(p.color, -0.2);
    ctx.lineWidth = 6 * pos.s;
    ctx.setLineDash([10 * pos.s, 8 * pos.s]);
    ctx.stroke();
    ctx.setLineDash([]);

    const k = Math.min((135 * pos.s) / spr.w, (135 * pos.s) / spr.h);
    ctx.scale(k, k);
    ctx.drawImage(spr.c, -spr.w / 2, -spr.h / 2);
    ctx.restore();
  });
}

export function renderThumbnail(
  ctx: CanvasRenderingContext2D,
  look: DollLook,
  cfg: ThumbnailConfig
) {
  setSeed(98765);
  const { w, h } = getThumbDimensions(cfg.format);
  const isPortrait = cfg.format === '1080x1920';
  const unit = w / 1280;
  const th = THEMES[cfg.theme];

  ctx.clearRect(0, 0, w, h);

  if (cfg.template === 'before_after') {
    // Split screen background
    drawStarburst(ctx, w * 0.72, h * 0.5, w, h, th.c1, th.c2, th.ray, 22);
    // Cool muted left half
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w * 0.52, 0);
    ctx.lineTo(w * 0.44, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.clip();
    drawStarburst(ctx, w * 0.25, h * 0.5, w, h, '#94A3B8', '#334155', '#CBD5E1', 18);
    ctx.restore();

    // Diagonal lightning divider
    ctx.save();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 18 * unit;
    ctx.beginPath();
    ctx.moveTo(w * 0.52, -20);
    ctx.lineTo(w * 0.44, h + 20);
    ctx.stroke();
    ctx.strokeStyle = '#1E110B';
    ctx.lineWidth = 8 * unit;
    ctx.stroke();
    ctx.restore();

    // Left undressed doll
    renderStaticDressedDoll(ctx, look, {
      cx: w * 0.24,
      cy: isPortrait ? h * 0.62 : h * 0.67,
      scale: (isPortrait ? 0.68 : 0.48) * unit * cfg.dollScale,
      expression: 'surprised',
      undressed: true,
      outlineWidth: cfg.stickerOutline * 0.85,
      armPose: 'normal',
      tilt: -0.05,
    });

    // Right dressed doll
    renderStaticDressedDoll(ctx, look, {
      cx: w * 0.75,
      cy: isPortrait ? h * 0.64 : h * 0.68,
      scale: (isPortrait ? 0.74 : 0.54) * unit * cfg.dollScale,
      expression: cfg.expression,
      outlineWidth: cfg.stickerOutline,
      armPose: 'cheer',
      tilt: 0.04,
      includePet: true,
    });

    if (cfg.showArrow) {
      drawCurvedArrow(
        ctx,
        w * 0.34,
        h * 0.44,
        w * 0.49,
        h * 0.26,
        w * 0.63,
        h * 0.42,
        unit * (isPortrait ? 1.05 : 0.9)
      );
    }

    if (cfg.showBadges) {
      drawBadgePill(ctx, 'ANTES', w * 0.21, h * 0.86, '#475569', unit * 0.9, -0.05);
      drawBadgePill(ctx, 'DEPOIS! ✨', w * 0.77, h * 0.86, th.badge, unit * 0.95, 0.04);
    }

    drawComicText(
      ctx,
      cfg.headline,
      w * 0.5,
      isPortrait ? h * 0.14 : h * 0.15,
      w * 0.88,
      Math.round((isPortrait ? 92 : 78) * unit),
      th.textGrad,
      -0.025,
      'center'
    );
  } else if (cfg.template === 'mystery_reveal') {
    drawStarburst(ctx, w * 0.66, h * 0.52, w, h, th.c1, th.c2, th.ray, 26);

    // Silhouette doll on left or top
    renderStaticDressedDoll(ctx, look, {
      cx: isPortrait ? w * 0.29 : w * 0.26,
      cy: isPortrait ? h * 0.63 : h * 0.67,
      scale: (isPortrait ? 0.65 : 0.48) * unit * cfg.dollScale,
      silhouette: true,
      outlineWidth: cfg.stickerOutline * 0.8,
      outlineColor: th.accent,
      armPose: 'wave',
      tilt: -0.06,
    });

    // Big Mystery "?" over silhouette
    drawComicText(
      ctx,
      '?',
      isPortrait ? w * 0.29 : w * 0.26,
      isPortrait ? h * 0.55 : h * 0.55,
      w * 0.4,
      Math.round((isPortrait ? 200 : 185) * unit),
      ['#FFFFFF', '#FDE047'],
      0.06,
      'center'
    );

    // Revealed dressed doll on right
    renderStaticDressedDoll(ctx, look, {
      cx: isPortrait ? w * 0.73 : w * 0.75,
      cy: isPortrait ? h * 0.66 : h * 0.69,
      scale: (isPortrait ? 0.74 : 0.54) * unit * cfg.dollScale,
      expression: cfg.expression,
      outlineWidth: cfg.stickerOutline,
      armPose: 'cheer',
      tilt: 0.04,
      includePet: true,
    });

    if (cfg.showArrow) {
      drawCurvedArrow(
        ctx,
        w * 0.37,
        h * 0.44,
        w * 0.5,
        h * 0.28,
        w * 0.62,
        h * 0.43,
        unit * 0.9
      );
    }

    drawComicText(
      ctx,
      cfg.headline,
      w * 0.5,
      isPortrait ? h * 0.14 : h * 0.15,
      w * 0.9,
      Math.round((isPortrait ? 92 : 76) * unit),
      th.textGrad,
      -0.02,
      'center'
    );
    if (cfg.showBadges) {
      drawBadgePill(ctx, cfg.badgeText, w * 0.5, isPortrait ? h * 0.25 : h * 0.28, th.badge, unit * 0.95, 0.03);
    }
  } else if (cfg.template === 'vs_battle') {
    drawStarburst(ctx, w * 0.5, h * 0.5, w, h, th.c1, th.c2, th.ray, 24);
    ctx.save();
    ctx.fillStyle = rgba('#000000', 0.12);
    ctx.fillRect(0, 0, w / 2, h);
    ctx.restore();

    renderStaticDressedDoll(ctx, look, {
      cx: w * 0.24,
      cy: isPortrait ? h * 0.63 : h * 0.67,
      scale: (isPortrait ? 0.7 : 0.5) * unit * cfg.dollScale,
      expression: 'happy',
      outlineWidth: cfg.stickerOutline,
      armPose: 'wave',
      tilt: -0.04,
      includePet: true,
    });

    renderStaticDressedDoll(ctx, cfg.altLook, {
      cx: w * 0.76,
      cy: isPortrait ? h * 0.63 : h * 0.67,
      scale: (isPortrait ? 0.7 : 0.5) * unit * cfg.dollScale,
      expression: 'wink',
      outlineWidth: cfg.stickerOutline,
      armPose: 'cheer',
      tilt: 0.04,
      includePet: true,
    });

    // Center VS burst
    drawComicText(
      ctx,
      'VS',
      w * 0.5,
      isPortrait ? h * 0.56 : h * 0.56,
      w * 0.3,
      Math.round(120 * unit),
      ['#FFFBEB', '#FB7185'],
      -0.08,
      'center'
    );

    if (cfg.showBadges) {
      drawBadgePill(ctx, 'LOOK A', w * 0.21, h * 0.87, Y.petrol, unit * 0.9, -0.04);
      drawBadgePill(ctx, 'LOOK B', w * 0.79, h * 0.87, th.badge, unit * 0.9, 0.04);
    }

    drawComicText(
      ctx,
      cfg.headline,
      w * 0.5,
      isPortrait ? h * 0.14 : h * 0.15,
      w * 0.9,
      Math.round((isPortrait ? 88 : 74) * unit),
      th.textGrad,
      -0.02,
      'center'
    );
  } else if (cfg.template === 'princess_glow') {
    drawStarburst(ctx, w * 0.5, h * 0.55, w, h, th.c1, th.c2, th.ray, 28);

    // Floating decorative crochet flowers & yarn balls behind doll
    yarnBall(ctx, w * 0.14, h * 0.78, 72 * unit, Y.terra);
    yarnBall(ctx, w * 0.86, h * 0.8, 68 * unit, Y.petrol);
    crochetFlower(ctx, w * 0.18, h * 0.34, 48 * unit, Y.cream, Y.mustard, 6);
    crochetFlower(ctx, w * 0.84, h * 0.36, 46 * unit, Y.rose, Y.cream, 6);
    pompon(ctx, w * 0.12, h * 0.56, 30 * unit, Y.mustard);
    pompon(ctx, w * 0.88, h * 0.62, 32 * unit, Y.olive);

    renderStaticDressedDoll(ctx, look, {
      cx: w * 0.5,
      cy: isPortrait ? h * 0.66 : h * 0.69,
      scale: (isPortrait ? 0.84 : 0.56) * unit * cfg.dollScale,
      expression: cfg.expression,
      outlineWidth: cfg.stickerOutline * 1.1,
      armPose: 'cheer',
      tilt: 0.02,
      includePet: true,
    });

    if (cfg.showArrow) {
      drawCurvedArrow(
        ctx,
        w * 0.24,
        h * 0.48,
        w * 0.33,
        h * 0.33,
        w * 0.42,
        h * 0.43,
        unit * 0.85
      );
    }

    drawComicText(
      ctx,
      cfg.headline,
      w * 0.5,
      isPortrait ? h * 0.14 : h * 0.15,
      w * 0.9,
      Math.round((isPortrait ? 92 : 78) * unit),
      th.textGrad,
      -0.025,
      'center'
    );
    if (cfg.showBadges) {
      drawBadgePill(ctx, cfg.badgeText, w * 0.5, isPortrait ? h * 0.25 : h * 0.28, th.badge, unit * 0.95, 0.03);
    }
  } else {
    // challenge_pop (hero right + big headline left for 16:9, top headline + hero bottom for 9:16)
    drawStarburst(
      ctx,
      isPortrait ? w * 0.5 : w * 0.72,
      isPortrait ? h * 0.62 : h * 0.52,
      w,
      h,
      th.c1,
      th.c2,
      th.ray,
      24
    );

    if (isPortrait) {
      drawFloatingWardrobeProps(
        ctx,
        look,
        [
          { x: w * 0.18, y: h * 0.45, s: 0.85, rot: -0.2 },
          { x: w * 0.84, y: h * 0.47, s: 0.85, rot: 0.2 },
        ],
        [look.top, look.bottom]
      );

      renderStaticDressedDoll(ctx, look, {
        cx: w * 0.5,
        cy: h * 0.69,
        scale: 0.82 * unit * cfg.dollScale,
        expression: cfg.expression,
        outlineWidth: cfg.stickerOutline * 1.1,
        armPose: 'cheer',
        tilt: 0.03,
        includePet: true,
      });

      drawComicText(
        ctx,
        cfg.headline,
        w * 0.5,
        h * 0.14,
        w * 0.88,
        Math.round(92 * unit),
        th.textGrad,
        -0.03,
        'center'
      );
      if (cfg.showBadges) {
        drawBadgePill(ctx, cfg.badgeText, w * 0.5, h * 0.27, th.badge, unit * 0.95, 0.03);
      }
      if (cfg.showArrow) {
        drawCurvedArrow(ctx, w * 0.22, h * 0.34, w * 0.34, h * 0.39, w * 0.42, h * 0.49, unit * 0.9);
      }
    } else {
      drawFloatingWardrobeProps(
        ctx,
        look,
        [
          { x: w * 0.14, y: h * 0.76, s: 0.92 * unit, rot: -0.18 },
          { x: w * 0.31, y: h * 0.79, s: 0.86 * unit, rot: 0.14 },
          { x: w * 0.46, y: h * 0.74, s: 0.8 * unit, rot: -0.12 },
        ],
        [look.top, look.bottom, look.shoes]
      );

      renderStaticDressedDoll(ctx, look, {
        cx: w * 0.74,
        cy: h * 0.68,
        scale: 0.58 * unit * cfg.dollScale,
        expression: cfg.expression,
        outlineWidth: cfg.stickerOutline * 1.1,
        armPose: 'cheer',
        tilt: -0.04,
        includePet: true,
      });

      drawComicText(
        ctx,
        cfg.headline,
        w * 0.07,
        h * 0.27,
        w * 0.5,
        Math.round(84 * unit),
        th.textGrad,
        -0.035,
        'left'
      );

      if (cfg.subHeadline.trim()) {
        drawComicText(
          ctx,
          cfg.subHeadline,
          w * 0.075,
          h * 0.48,
          w * 0.48,
          Math.round(38 * unit),
          ['#FFF7ED', '#FED7AA'],
          -0.02,
          'left'
        );
      }

      if (cfg.showBadges) {
        drawBadgePill(ctx, cfg.badgeText, w * 0.2, h * 0.11, th.badge, unit * 0.95, -0.05);
      }

      if (cfg.showArrow) {
        drawCurvedArrow(ctx, w * 0.44, h * 0.38, w * 0.54, h * 0.24, w * 0.63, h * 0.36, unit * 0.95);
      }
    }
  }

  // Reaction Emoji Sticker
  if (cfg.reactionEmoji && cfg.showBadges) {
    ctx.save();
    const rx = isPortrait ? w * 0.86 : w * 0.91;
    const ry = isPortrait ? h * 0.28 : h * 0.16;
    ctx.translate(rx, ry);
    ctx.rotate(0.14);
    ctx.shadowColor = 'rgba(0,0,0,0.4)';
    ctx.shadowBlur = 14 * unit;
    ctx.shadowOffsetY = 6 * unit;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, 0, 58 * unit, 0, TAU);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.font = `${Math.round(68 * unit)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(cfg.reactionEmoji, 0, 4 * unit);
    ctx.restore();
  }

  // Sparkle stars
  if (cfg.showSparkles) {
    drawSparkleStar(ctx, w * 0.08, h * 0.14, 24 * unit, th.accent);
    drawSparkleStar(ctx, w * 0.92, h * 0.72, 28 * unit, '#FFFFFF');
    drawSparkleStar(ctx, w * 0.56, h * 0.18, 20 * unit, th.accent);
    drawSparkleStar(ctx, w * 0.42, h * 0.84, 22 * unit, '#FFFFFF');
  }

  // High-CTR crisp inner frame accent
  ctx.save();
  ctx.strokeStyle = rgba('#FFFFFF', 0.55);
  ctx.lineWidth = 10 * unit;
  ctx.strokeRect(8 * unit, 8 * unit, w - 16 * unit, h - 16 * unit);
  ctx.restore();
}
