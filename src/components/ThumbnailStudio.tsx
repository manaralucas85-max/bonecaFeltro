import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  RefreshCw,
  Shuffle,
  Sparkles,
  Wand2,
} from 'lucide-react';
import {
  DollExpression,
  DollLook,
  ThumbnailConfig,
  ThumbnailFormat,
  ThumbnailTemplate,
  ThumbnailTheme,
} from '../crochet/types';
import { createRandomLook } from '../crochet/renderer';
import {
  THUMB_PRESETS,
  getThumbDimensions,
  renderThumbnail,
} from '../crochet/thumbnailGenerator';
import { createCanvas } from '../crochet/textures';
import { EXPRESSION_POSES } from '../crochet/paperAndDolls';

interface ThumbnailStudioProps {
  look: DollLook;
  channelTitle: string;
  onRandomizeMainLook: () => void;
  onToast: (msg: string, kind?: 'ok' | 'warn' | 'err') => void;
}

const THEME_OPTIONS: Array<{ id: ThumbnailTheme; label: string; swatches: [string, string] }> = [
  { id: 'sunny_coral', label: 'Sol & Coral', swatches: ['#FFF066', '#FF5E3A'] },
  { id: 'candy_sky', label: 'Algodão Doce', swatches: ['#7DF9FF', '#FF5C8D'] },
  { id: 'atelier_gold', label: 'Ateliê Dourado', swatches: ['#FDE68A', '#C4623C'] },
  { id: 'berry_magic', label: 'Magia Berry', swatches: ['#FF77B7', '#6D28D9'] },
  { id: 'mint_party', label: 'Festa Menta', swatches: ['#A7F3D0', '#059669'] },
];

const EXPRESSIONS: Array<{ id: DollExpression; label: string }> = EXPRESSION_POSES.map((e) => ({
  id: e.id,
  label: e.name,
}));

const EMOJIS = ['😱', '🤩', '🎁', '👑', '🧶', '🔥', '🤔', '💖'];

interface GeneratedVariant {
  id: string;
  dataUrl: string;
  config: ThumbnailConfig;
  label: string;
}

export const ThumbnailStudio: React.FC<ThumbnailStudioProps> = ({
  look,
  channelTitle,
  onRandomizeMainLook,
  onToast,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [config, setConfig] = useState<ThumbnailConfig>(() => ({
    template: 'before_after',
    format: '1280x720',
    theme: 'sunny_coral',
    headline: 'ANTES vs DEPOIS!',
    subHeadline: 'TRANSFORMAÇÃO DE CROCHÊ',
    badgeText: 'INCRÍVEL!',
    reactionEmoji: '😱',
    showArrow: true,
    showSparkles: true,
    showBadges: true,
    stickerOutline: 20,
    dollScale: 1,
    expression: 'surprised',
    altLook: createRandomLook(),
  }));

  const [feedPreviewUrl, setFeedPreviewUrl] = useState<string>('');
  const [variants, setVariants] = useState<GeneratedVariant[]>([]);

  const dims = getThumbDimensions(config.format);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = dims.w;
    canvas.height = dims.h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    renderThumbnail(ctx, look, config);
    setFeedPreviewUrl(canvas.toDataURL('image/jpeg', 0.85));
  }, [look, config, dims.w, dims.h]);

  const applyPreset = (id: ThumbnailTemplate) => {
    const p = THUMB_PRESETS.find((x) => x.id === id);
    if (!p) return;
    setConfig((prev) => ({
      ...prev,
      template: p.id,
      headline: p.headline,
      subHeadline: p.subHeadline,
      badgeText: p.badgeText,
      reactionEmoji: p.reactionEmoji,
      expression: id === 'before_after' || id === 'mystery_reveal' ? 'surprised' : 'excited',
    }));
  };

  const downloadThumbnail = (ext: 'png' | 'jpeg', customCfg?: ThumbnailConfig) => {
    const targetCfg = customCfg || config;
    const d = getThumbDimensions(targetCfg.format);
    const off = createCanvas(d.w, d.h);
    const ox = off.getContext('2d');
    if (!ox) return;
    renderThumbnail(ox, look, targetCfg);
    const url = off.toDataURL(ext === 'png' ? 'image/png' : 'image/jpeg', 0.95);
    const a = document.createElement('a');
    a.href = url;
    a.download = `thumbnail-${targetCfg.template}-${targetCfg.format}.${ext === 'png' ? 'png' : 'jpg'}`;
    a.click();
    onToast(`Thumbnail ${d.w}×${d.h} baixada em ${ext.toUpperCase()}`, 'ok');
  };

  const generate4Variations = () => {
    const templates: ThumbnailTemplate[] = [
      'before_after',
      'mystery_reveal',
      'challenge_pop',
      'vs_battle',
    ];
    const themes: ThumbnailTheme[] = ['sunny_coral', 'candy_sky', 'berry_magic', 'mint_party'];
    const expressions: DollExpression[] = ['surprised', 'excited', 'happy', 'wink'];
    const nextVariants: GeneratedVariant[] = templates.map((tpl, idx) => {
      const preset = THUMB_PRESETS.find((p) => p.id === tpl)!;
      const cfg: ThumbnailConfig = {
        ...config,
        template: tpl,
        theme: themes[idx % themes.length],
        headline: preset.headline,
        subHeadline: preset.subHeadline,
        badgeText: preset.badgeText,
        reactionEmoji: preset.reactionEmoji,
        expression: expressions[idx % expressions.length],
        altLook: createRandomLook(),
      };
      const d = getThumbDimensions(cfg.format);
      const off = createCanvas(d.w, d.h);
      const ox = off.getContext('2d')!;
      renderThumbnail(ox, look, cfg);
      return {
        id: `${tpl}-${idx}`,
        dataUrl: off.toDataURL('image/jpeg', 0.9),
        config: cfg,
        label: preset.label,
      };
    });
    setVariants(nextVariants);
    onToast('4 variações de alta CTR geradas', 'ok');
  };

  const isPortrait = config.format === '1080x1920';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_400px] gap-6 items-start">
      {/* Left/Main Thumbnail Stage */}
      <div className="flex flex-col gap-5">
        {/* Format & Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-[#281D18] border border-[#453227] rounded-xl px-4 py-3">
          <div className="flex items-center gap-1 p-1 bg-[#1C1411] rounded-lg border border-[#3C2B22]">
            {(
              [
                ['1280x720', 'YouTube 1280×720'],
                ['1920x1080', 'Full HD 1920×1080'],
                ['1080x1920', 'Capa Shorts 1080×1920'],
              ] as Array<[ThumbnailFormat, string]>
            ).map(([fmt, label]) => (
              <button
                key={fmt}
                type="button"
                onClick={() => setConfig((prev) => ({ ...prev, format: fmt }))}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  config.format === fmt
                    ? 'bg-[#E0A32E] text-[#24160E]'
                    : 'text-[#C6A987] hover:text-[#F8EDDC]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={generate4Variations}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#3A2A22] hover:bg-[#49362C] text-[#F8EDDC] border border-[#563F33] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Wand2 className="w-3.5 h-3.5 text-[#E0A32E]" />
              Gerar 4 variações
            </button>
            <button
              type="button"
              onClick={() => downloadThumbnail('png')}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg bg-[#E0A32E] hover:bg-[#ebb13e] text-[#24160E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Baixar PNG
            </button>
          </div>
        </div>

        {/* Main Canvas Viewport */}
        <div className="flex justify-center bg-[#140E0C] border border-[#3B2A21] rounded-2xl p-4 sm:p-6">
          <div
            className={`relative overflow-hidden rounded-xl shadow-2xl border border-[#543D31] ${
              isPortrait ? 'w-full max-w-[360px] aspect-[9/16]' : 'w-full max-w-[920px] aspect-video'
            }`}
          >
            <canvas ref={canvasRef} className="block w-full h-full object-contain" />
          </div>
        </div>

        {/* Bottom Grid: Feed Legibility Preview + Generated 4 Variations */}
        <div className="grid grid-cols-1 md:grid-cols-[300px_1fr] gap-5 items-start">
          {/* Small Feed Preview */}
          <div className="bg-[#251B16] border border-[#3E2D24] rounded-xl p-4">
            <p className="text-xs font-semibold text-[#C6A987] mb-3">
              Prévia no feed do YouTube
            </p>
            <div className="bg-[#0F0F0F] rounded-lg p-2.5 border border-[#2A2A2A]">
              <div className="relative rounded-md overflow-hidden aspect-video bg-[#1A1A1A] mb-2">
                {feedPreviewUrl && (
                  <img
                    src={feedPreviewUrl}
                    alt="Prévia no feed"
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                )}
                <span className="absolute bottom-1.5 right-1.5 bg-black/85 text-white text-[10px] font-bold px-1.5 py-0.5 rounded tabular-nums">
                  01:00
                </span>
              </div>
              <div className="flex gap-2.5 items-start">
                <div className="w-7 h-7 rounded-full bg-[#C4623C] text-white text-xs font-bold grid place-items-center shrink-0">
                  ✿
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-white leading-snug line-clamp-2">
                    {config.headline} — Vestindo Boneca de Crochê!
                  </div>
                  <div className="text-[11px] text-[#AAAAAA] mt-0.5 truncate">
                    {channelTitle || 'Ateliê Amigurumi Kids'} · Estreia
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 4 Instant Variations */}
          <div className="bg-[#251B16] border border-[#3E2D24] rounded-xl p-4">
            <div className="flex items-center justify-between gap-3 mb-3">
              <div>
                <h3 className="text-sm font-semibold text-[#F8EDDC]">
                  Variações prontas para testar CTR
                </h3>
                <p className="text-xs text-[#C6A987]">
                  Clique em uma variação para aplicar ou baixar imediatamente.
                </p>
              </div>
              <button
                type="button"
                onClick={generate4Variations}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#3A2A22] hover:bg-[#49362C] text-[#F8EDDC] border border-[#563F33] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Atualizar
              </button>
            </div>

            {variants.length === 0 ? (
              <div className="border border-dashed border-[#49362B] rounded-lg py-7 px-4 text-center">
                <p className="text-xs text-[#C6A987] mb-3">
                  Gere 4 estilos diferentes de thumbnail com o look atual da boneca.
                </p>
                <button
                  type="button"
                  onClick={generate4Variations}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-[#C4623C] hover:bg-[#d36d45] text-white transition-colors cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Gerar 4 variações agora
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {variants.map((v) => (
                  <div
                    key={v.id}
                    className="group relative rounded-lg overflow-hidden border border-[#49362B] bg-[#18110E]"
                  >
                    <button
                      type="button"
                      onClick={() => setConfig(v.config)}
                      className="block w-full text-left cursor-pointer"
                    >
                      <img
                        src={v.dataUrl}
                        alt={v.label}
                        className="w-full aspect-video object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </button>
                    <div className="flex items-center justify-between px-2.5 py-1.5 text-xs">
                      <span className="font-medium text-[#E8D5BC] truncate">{v.label}</span>
                      <button
                        type="button"
                        onClick={() => downloadThumbnail('png', v.config)}
                        className="text-[#E0A32E] hover:underline font-semibold shrink-0 cursor-pointer"
                      >
                        Baixar
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Right Thumbnail Controls Inspector */}
      <aside className="bg-[#251B16] border border-[#3E2D24] rounded-2xl p-4 flex flex-col gap-5 lg:max-h-[calc(100vh-120px)] lg:overflow-y-auto">
        <div>
          <h2 className="font-display text-base font-bold text-[#F8EDDC] mb-2">
            Modelo de Alta CTR
          </h2>
          <div className="grid grid-cols-2 gap-2">
            {THUMB_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p.id)}
                className={`px-3 py-2 text-xs font-semibold rounded-lg border text-left transition-colors cursor-pointer ${
                  config.template === p.id
                    ? 'bg-[#C4623C] border-[#E08A5E] text-white'
                    : 'bg-[#1C1411] border-[#3E2D24] text-[#C6A987] hover:text-[#F8EDDC]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="border-t border-[#3E2D24] pt-4 flex flex-col gap-3">
          <h2 className="font-display text-base font-bold text-[#F8EDDC]">
            Texto & Gatilho Visual
          </h2>
          <div>
            <label className="block text-xs font-semibold text-[#C6A987] mb-1">
              Título Principal (grande e legível)
            </label>
            <input
              type="text"
              value={config.headline}
              onChange={(e) => setConfig((prev) => ({ ...prev, headline: e.target.value }))}
              className="w-full px-3 py-2 text-sm font-semibold rounded-lg bg-[#1C1411] border border-[#443127] text-[#F8EDDC] focus:outline-none focus:border-[#E0A32E]"
            />
          </div>

          {config.template === 'challenge_pop' && config.format !== '1080x1920' && (
            <div>
              <label className="block text-xs font-semibold text-[#C6A987] mb-1">
                Subtítulo de Apoio
              </label>
              <input
                type="text"
                value={config.subHeadline}
                onChange={(e) => setConfig((prev) => ({ ...prev, subHeadline: e.target.value }))}
                className="w-full px-3 py-2 text-sm font-semibold rounded-lg bg-[#1C1411] border border-[#443127] text-[#F8EDDC] focus:outline-none focus:border-[#E0A32E]"
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-semibold text-[#C6A987] mb-1">
                Selo / Etiqueta
              </label>
              <input
                type="text"
                value={config.badgeText}
                onChange={(e) => setConfig((prev) => ({ ...prev, badgeText: e.target.value }))}
                className="w-full px-3 py-2 text-xs font-semibold rounded-lg bg-[#1C1411] border border-[#443127] text-[#F8EDDC] focus:outline-none focus:border-[#E0A32E]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#C6A987] mb-1">
                Reação
              </label>
              <div className="flex flex-wrap gap-1">
                {EMOJIS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => setConfig((prev) => ({ ...prev, reactionEmoji: em }))}
                    className={`w-7 h-7 rounded-md text-sm grid place-items-center cursor-pointer ${
                      config.reactionEmoji === em
                        ? 'bg-[#E0A32E] text-[#24160E]'
                        : 'bg-[#1C1411] hover:bg-[#35261F]'
                    }`}
                  >
                    {em}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-[#3E2D24] pt-4 flex flex-col gap-3">
          <h2 className="font-display text-base font-bold text-[#F8EDDC]">
            Paleta & Explosão de Fundo
          </h2>
          <div className="grid grid-cols-1 gap-2">
            {THEME_OPTIONS.map((th) => (
              <button
                key={th.id}
                type="button"
                onClick={() => setConfig((prev) => ({ ...prev, theme: th.id }))}
                className={`flex items-center justify-between px-3 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                  config.theme === th.id
                    ? 'bg-[#3A2A22] border-[#E0A32E] text-[#F8EDDC]'
                    : 'bg-[#1C1411] border-[#3E2D24] text-[#C6A987] hover:text-[#F8EDDC]'
                }`}
              >
                <span>{th.label}</span>
                <span className="flex items-center gap-1">
                  <span
                    className="w-4 h-4 rounded-sm border border-white/30"
                    style={{ backgroundColor: th.swatches[0] }}
                  />
                  <span
                    className="w-4 h-4 rounded-sm border border-white/30"
                    style={{ backgroundColor: th.swatches[1] }}
                  />
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="border-t border-[#3E2D24] pt-4 flex flex-col gap-3">
          <h2 className="font-display text-base font-bold text-[#F8EDDC]">
            Boneca & Recorte Sticker
          </h2>
          <div className="grid grid-cols-2 gap-2">
            {EXPRESSIONS.map((exp) => (
              <button
                key={exp.id}
                type="button"
                onClick={() => setConfig((prev) => ({ ...prev, expression: exp.id }))}
                className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                  config.expression === exp.id
                    ? 'bg-[#E0A32E] border-[#E0A32E] text-[#24160E]'
                    : 'bg-[#1C1411] border-[#3E2D24] text-[#C6A987]'
                }`}
              >
                {exp.label}
              </button>
            ))}
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold text-[#C6A987] mb-1">
              <span>Contorno Branco Sticker</span>
              <span className="text-[#E0A32E] tabular-nums">{config.stickerOutline} px</span>
            </div>
            <input
              type="range"
              min={0}
              max={34}
              step={2}
              value={config.stickerOutline}
              onChange={(e) =>
                setConfig((prev) => ({ ...prev, stickerOutline: parseInt(e.target.value, 10) }))
              }
              className="studio-range"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold text-[#C6A987] mb-1">
              <span>Zoom da Boneca</span>
              <span className="text-[#E0A32E] tabular-nums">
                {Math.round(config.dollScale * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.75}
              max={1.25}
              step={0.02}
              value={config.dollScale}
              onChange={(e) =>
                setConfig((prev) => ({ ...prev, dollScale: parseFloat(e.target.value) }))
              }
              className="studio-range"
            />
          </div>

          <div className="grid grid-cols-3 gap-2 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setConfig((prev) => ({ ...prev, showArrow: !prev.showArrow }))}
              className={`px-2 py-2 rounded-lg border cursor-pointer ${
                config.showArrow
                  ? 'bg-[#3A2A22] border-[#E0A32E] text-[#F8EDDC]'
                  : 'bg-[#1C1411] border-[#3E2D24] text-[#9E8468]'
              }`}
            >
              Seta
            </button>
            <button
              type="button"
              onClick={() => setConfig((prev) => ({ ...prev, showBadges: !prev.showBadges }))}
              className={`px-2 py-2 rounded-lg border cursor-pointer ${
                config.showBadges
                  ? 'bg-[#3A2A22] border-[#E0A32E] text-[#F8EDDC]'
                  : 'bg-[#1C1411] border-[#3E2D24] text-[#9E8468]'
              }`}
            >
              Selos
            </button>
            <button
              type="button"
              onClick={() => setConfig((prev) => ({ ...prev, showSparkles: !prev.showSparkles }))}
              className={`px-2 py-2 rounded-lg border cursor-pointer ${
                config.showSparkles
                  ? 'bg-[#3A2A22] border-[#E0A32E] text-[#F8EDDC]'
                  : 'bg-[#1C1411] border-[#3E2D24] text-[#9E8468]'
              }`}
            >
              Brilhos
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={onRandomizeMainLook}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-[#3A2A22] hover:bg-[#49362C] text-[#F8EDDC] border border-[#563F33] cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5" />
              Trocar Look
            </button>
            <button
              type="button"
              onClick={() => setConfig((prev) => ({ ...prev, altLook: createRandomLook() }))}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-[#3A2A22] hover:bg-[#49362C] text-[#F8EDDC] border border-[#563F33] cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5" />
              Trocar Look B
            </button>
          </div>
        </div>

        <div className="border-t border-[#3E2D24] pt-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => downloadThumbnail('png')}
            className="inline-flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-bold rounded-lg bg-[#E0A32E] hover:bg-[#ebb13e] text-[#24160E] cursor-pointer"
          >
            <Download className="w-4 h-4" />
            PNG HD
          </button>
          <button
            type="button"
            onClick={() => downloadThumbnail('jpeg')}
            className="inline-flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-bold rounded-lg bg-[#C4623C] hover:bg-[#d36d45] text-white cursor-pointer"
          >
            <Download className="w-4 h-4" />
            JPG (&lt;2MB)
          </button>
        </div>
      </aside>
    </div>
  );
};
