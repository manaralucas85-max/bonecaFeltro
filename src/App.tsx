import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Brush,
  Download,
  Film,
  Image as ImageIcon,
  Layers,
  Monitor,
  Music,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Search,
  Shuffle,
  SkipBack,
  SkipForward,
  Sliders,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  CrochetPiece,
  DollBaseId,
  DollLook,
  ExportProgress,
  ExportResult,
  ExpressionPoseId,
  FormatMode,
  GameModeId,
  OpeningStyleId,
  PaperTypeId,
  PetId,
  PieceCategory,
  StudioMode,
  StudioParams,
  VideoSceneBlock,
} from './crochet/types';
import {
  PIECES,
  PIECES_ACC,
  PIECES_BOTTOM,
  PIECES_HAIR,
  PIECES_SHOES,
  PIECES_TOP,
  buildDoll,
  buildPieces,
  clearDollCache,
  thumbForPiece,
} from './crochet/dollAndWardrobe';
import {
  DOLL_BASES,
  EXPRESSION_POSES,
  PAPER_TYPES,
} from './crochet/paperAndDolls';
import { PETS } from './crochet/petsAndWardrobeExtra';
import {
  OverlaySet,
  SCENES,
  buildOverlaysForFormat,
  buildScenesForFormat,
  getSceneThumb,
} from './crochet/scenes';
import {
  CONFETTI_COLORS,
  OPENING_STYLES,
  PCOLS,
  SCENES_T,
  TimelineRuntime,
  burstParticles,
  computePose,
  createInitialRuntime,
  createRandomLook,
  createThemedRandomLook,
  equipSlot,
  getStageDimensions,
  partMatrix,
  rateAt,
  realForT,
  rebuildTo,
  renderStageFrame,
  sceneIndexAt,
  slotProgress,
  spawnParticle,
  unequipSlot,
  updateParticles,
} from './crochet/renderer';
import {
  TAU,
  clamp,
  fmtTime,
  pickR,
  pickS,
  renderStyleState,
  rr,
} from './crochet/textures';
import { audioEngine } from './crochet/audio';
import { VideoExporter, getExportCapabilityText } from './crochet/exporter';
import { ThumbnailStudio } from './components/ThumbnailStudio';

type InspectorTab = 'wardrobe' | 'doll' | 'scene' | 'studio' | 'export';

const PIECE_TABS: Array<[PieceCategory, string]> = [
  ['hair', 'Cabelos'],
  ['top', 'Blusas'],
  ['bottom', 'Saias & Calças'],
  ['shoes', 'Calçados'],
  ['acc', 'Acessórios'],
];

const GAME_MODES: Array<{ id: GameModeId; label: string; desc: string }> = [
  { id: 'parade', label: 'Desfile', desc: 'Abertura com tesoura, desdobrar e guirlanda no final' },
  { id: 'free', label: 'Estúdio Livre', desc: 'Monte qualquer combinação de roupas e papéis livremente' },
  { id: 'roulette', label: 'Sorteio', desc: 'Roleta divertida sorteia boneca, roupa, pet e cenário' },
  { id: 'battle', label: 'Batalha de Looks', desc: 'Look A contra Look B lado a lado com placar' },
  { id: 'mystery', label: 'Look Misterioso', desc: 'Cartas surpresa para revelar peça por peça' },
  { id: 'color_challenge', label: 'Desafio da Cor', desc: 'Vista a boneca seguindo a cor sorteada' },
  { id: 'blind_box', label: 'Caixa Surpresa', desc: 'Abra caixinhas surpresa com chuva de confete' },
  { id: 'stage_show', label: 'Palco Show', desc: 'Holofotes de show com confete e dança' },
  { id: 'before_after', label: 'Antes & Depois', desc: 'Comparação lado a lado pronta para gravar' },
  { id: 'collection', label: 'Coleção', desc: 'Salve suas bonecas favoritas no navegador' },
];

const COLOR_CHALLENGES = [
  { id: 'rose', label: 'Rosa Kawaii', hex: '#EC4899', hair: 'hair_kpop_split', top: 'top_kimono', bottom: 'bot_tutu', shoes: 'shoe_ballet', paper: 'glitter' as PaperTypeId },
  { id: 'galaxy', label: 'Galáxia Roxa', hex: '#7C3AED', hair: 'hair_galaxy', top: 'top_magician', bottom: 'bot_galaxy', shoes: 'shoe_galaxy', paper: 'holographic' as PaperTypeId },
  { id: 'gold', label: 'Sol Dourado', hex: '#EAB308', hair: 'hair_princess', top: 'top_hanbok', bottom: 'bot_junina', shoes: 'shoe_gladiator', paper: 'sheet_music' as PaperTypeId },
  { id: 'forest', label: 'Verde Bosque', hex: '#16A34A', hair: 'hair_pixie', top: 'top_fairy', bottom: 'bot_cargo', shoes: 'shoe_cloud', paper: 'origami' as PaperTypeId },
  { id: 'news', label: 'Kirigami Jornal', hex: '#94A3B8', hair: 'hair_cloud_curls', top: 'top_newspaper', bottom: 'bot_newspaper', shoes: 'shoe_crystal', paper: 'newspaper' as PaperTypeId },
];

interface SavedDollEntry {
  id: string;
  name: string;
  look: DollLook;
  scene: number;
  savedAt: number;
}

const COLLECTION_KEY = 'paperdoll_crochet_collection_v1';

const DEFAULT_PARAMS: StudioParams = {
  speed: 1,
  zoom: 1,
  fuzz: 1,
  glow: 1,
  relief: 1,
  shadow: 1,
  grain: 1,
  frame: true,
};

interface ToastItem {
  id: number;
  msg: string;
  kind?: 'ok' | 'warn' | 'err';
}

export default function App() {
  const [studioMode, setStudioMode] = useState<StudioMode>('video');
  const [format, setFormat] = useState<FormatMode>('16:9');
  const [showSafeZones, setShowSafeZones] = useState(false);
  const [channelTitle, setChannelTitle] = useState('Crochet Doll  ✿  Ateliê Kids');

  const [ready, setReady] = useState(false);
  const [loadProgress, setLoadProgress] = useState(10);
  const [loadText, setLoadText] = useState('Preparando o ateliê de crochê…');

  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('wardrobe');
  const [wardrobeCat, setWardrobeCat] = useState<PieceCategory>('hair');
  const [wardrobeSearch, setWardrobeSearch] = useState('');
  const [sceneTagFilter, setSceneTagFilter] = useState('Todos');

  const [gameMode, setGameMode] = useState<GameModeId>('parade');
  const [altLook, setAltLook] = useState<DollLook>(() => ({
    hair: 'hair_galaxy',
    top: 'top_kimono',
    bottom: 'bot_kimono',
    shoes: 'shoe_clog',
    acc: ['acc_angel_wings', 'acc_hand_fan'],
    dollBase: 'kitty',
    paper: 'holographic',
    pet: 'dragon',
    pose: 'victory',
  }));
  const [battleVotes, setBattleVotes] = useState({ a: 0, b: 0 });
  const [mysteryRevealed, setMysteryRevealed] = useState<Record<string, boolean>>({});
  const [savedDolls, setSavedDolls] = useState<SavedDollEntry[]>(() => {
    try {
      const raw = localStorage.getItem(COLLECTION_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [saveDollName, setSaveDollName] = useState('');

  const [playing, setPlaying] = useState(true);
  const [autoMode, setAutoMode] = useState(true);
  const [soundOn, setSoundOn] = useState(true);
  const [musicVol, setMusicVol] = useState(0.55);
  const [sfxVol, setSfxVol] = useState(0.8);
  const [musicDesc, setMusicDesc] = useState(
    'Trilha padrão: caixinha de música e harpa suave — gerada ao vivo e incluída no vídeo.'
  );

  const [params, setParams] = useState<StudioParams>(DEFAULT_PARAMS);
  const [sceneIdx, setSceneIdx] = useState(0);
  const [look, setLook] = useState<DollLook>(() => ({
    hair: 'hair_waves',
    top: 'top_sweater',
    bottom: 'bot_skirt',
    shoes: 'shoe_bootie',
    acc: ['acc_hat', 'acc_necklace', 'acc_bag', 'acc_shawl'],
    dollBase: 'classic',
    paper: 'crochet',
    pet: 'capybara',
    pose: 'happy',
  }));

  const [timelineInfo, setTimelineInfo] = useState({
    lt: 0,
    elapsed: 0,
    total: 60,
    sceneIndex: 0,
    cycle: 0,
  });

  const [fps, setFps] = useState(30);
  const [duration, setDuration] = useState(60);
  const [includeMusic, setIncludeMusic] = useState(true);
  const [videoQueue, setVideoQueue] = useState<VideoSceneBlock[]>([]);
  const [useVideoQueue, setUseVideoQueue] = useState(false);
  const [blockDuration, setBlockDuration] = useState<15 | 30 | 60>(30);
  const [sameThemeKeepDoll, setSameThemeKeepDoll] = useState(false);
  const [sameThemeCount, setSameThemeCount] = useState(4);
  const [openingStyle, setOpeningStyle] = useState<OpeningStyleId>('scissors_unfold');
  const [exportCapability, setExportCapability] = useState('Verificando gravador do navegador…');
  const [exportProgress, setExportProgress] = useState<ExportProgress>({
    active: false,
    progress: 0,
    title: '',
    subtitle: '',
    meta: '',
  });
  const [exportResult, setExportResult] = useState<ExportResult | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const [pieceThumbs, setPieceThumbs] = useState<Record<string, string>>({});
  const [sceneThumbs, setSceneThumbs] = useState<string[]>([]);

  const stageCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const runtimeRef = useRef<TimelineRuntime>(createInitialRuntime());
  const paramsRef = useRef<StudioParams>(DEFAULT_PARAMS);
  const formatRef = useRef<FormatMode>('16:9');
  const gameModeRef = useRef<GameModeId>('parade');
  const altLookRef = useRef<DollLook>(altLook);
  const safeZonesRef = useRef(false);
  const videoQueueRef = useRef<VideoSceneBlock[]>([]);
  const useVideoQueueRef = useRef(false);
  const bgRef = useRef<HTMLCanvasElement[]>([]);
  const ovRef = useRef<OverlaySet | null>(null);
  const exporterRef = useRef<VideoExporter>(new VideoExporter());

  const addToast = useCallback((msg: string, kind?: 'ok' | 'warn' | 'err') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-3), { id, msg, kind }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2800);
  }, []);

  const refreshPieceThumbs = useCallback(() => {
    const map: Record<string, string> = {};
    Object.keys(PIECES).forEach((id) => {
      map[id] = thumbForPiece(id);
    });
    setPieceThumbs(map);
  }, []);

  const rebuildEnvironment = useCallback(
    (fmt: FormatMode, title: string) => {
      const bgs = buildScenesForFormat(fmt);
      bgRef.current = bgs;
      ovRef.current = buildOverlaysForFormat(fmt, title);
      // Preload first 3 thumbnails immediately; generate extra 20 scene thumbs progressively when needed
      const thumbs = SCENES.map((_, idx) => (idx <= 2 ? getSceneThumb(fmt, idx, bgs) : ''));
      setSceneThumbs(thumbs);
    },
    []
  );

  // Lazy-populate remaining 20 scene thumbnails whenever the Scene inspector opens or format changes
  useEffect(() => {
    if (!ready || inspectorTab !== 'scene') return;
    let cancelled = false;
    const loadMissing = async () => {
      for (let i = 3; i < SCENES.length; i++) {
        if (cancelled) return;
        const url = getSceneThumb(format, i, bgRef.current);
        setSceneThumbs((prev) => {
          if (prev[i] === url) return prev;
          const next = prev.slice();
          next[i] = url;
          return next;
        });
        await new Promise((r) => setTimeout(r, 12));
      }
    };
    void loadMissing();
    return () => {
      cancelled = true;
    };
  }, [ready, inspectorTab, format]);

  // Initial load of procedural sprites & scenes
  useEffect(() => {
    let alive = true;
    const init = async () => {
      setLoadProgress(20);
      setLoadText('Tecendo a boneca de amigurumi…');
      if (document.fonts && document.fonts.ready) {
        await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]);
      }
      if (!alive) return;

      buildDoll();
      setLoadProgress(50);
      setLoadText('Crochetando as peças do guarda-roupa…');
      buildPieces();
      refreshPieceThumbs();

      setLoadProgress(80);
      setLoadText('Montando os cenários YouTube Kids & Shorts…');
      rebuildEnvironment(formatRef.current, channelTitle);
      rebuildTo(runtimeRef.current, 0);

      setLoadProgress(100);
      setLoadText('Pronto! ✿');
      setReady(true);
    };
    void init();
    return () => {
      alive = false;
    };
  }, [refreshPieceThumbs, rebuildEnvironment]);

  // Keep format & scenes synced
  useEffect(() => {
    formatRef.current = format;
    if (!ready) return;
    const canvas = stageCanvasRef.current;
    const { W, H } = getStageDimensions(format);
    if (canvas) {
      canvas.width = W;
      canvas.height = H;
    }
    rebuildEnvironment(format, channelTitle);
  }, [format, channelTitle, ready, rebuildEnvironment]);

  useEffect(() => {
    safeZonesRef.current = showSafeZones;
  }, [showSafeZones]);

  useEffect(() => {
    paramsRef.current = params;
  }, [params]);

  useEffect(() => {
    gameModeRef.current = gameMode;
  }, [gameMode]);

  useEffect(() => {
    altLookRef.current = altLook;
  }, [altLook]);

  useEffect(() => {
    videoQueueRef.current = videoQueue;
    useVideoQueueRef.current = useVideoQueue;
    const S = runtimeRef.current;
    if (useVideoQueue && videoQueue.length > 0) {
      S.cycleDur = blockDuration;
      S.totalCycles = videoQueue.length;
      S.dur = videoQueue.length * blockDuration;
    } else {
      S.totalCycles = duration <= 60 ? 1 : Math.ceil(duration / 60);
      S.cycleDur = duration <= 60 ? duration : 60;
      S.dur = duration;
    }
  }, [videoQueue, useVideoQueue, blockDuration, duration]);

  useEffect(() => {
    void getExportCapabilityText(fps, format).then(setExportCapability);
  }, [fps, format]);

  // Rebuild piece textures smoothly when relief or shadow sliders change
  useEffect(() => {
    if (!ready) return;
    const timer = window.setTimeout(() => {
      renderStyleState.relief = params.relief;
      renderStyleState.shadow = params.shadow;
      clearDollCache();
      buildDoll(runtimeRef.current.look.dollBase || 'classic');
      buildPieces();
      refreshPieceThumbs();
    }, 220);
    return () => window.clearTimeout(timer);
  }, [params.relief, params.shadow, ready, refreshPieceThumbs]);

  // Main animation & recording loop
  useEffect(() => {
    if (!ready) return;
    let rafId = 0;
    let last = 0;
    let uiTick = 0;
    let ambientAcc = 0;
    let sparkTimer = 0;
    let tickAcc = 0;
    let finaleFired = -1;
    let unfoldConfettiFired = -1;

    const frame = (now: number) => {
      rafId = requestAnimationFrame(frame);
      if (!last) last = now;
      let dt = (now - last) / 1000;
      last = now;
      if (dt > 0.12) dt = 0.12;

      const S = runtimeRef.current;
      const P = paramsRef.current;
      const fmt = formatRef.current;
      const dim = getStageDimensions(fmt);
      const adt = dt * P.speed;
      const exp = exporterRef.current;

      if (S.playing && !exp.finishing) {
        S.prevT = S.T;
        const rate = rateAt(S);
        S.T += adt * rate;
        S.realElapsed += adt;
        const maxT = (S.totalCycles || 1) * 60;
        if (S.T >= maxT) {
          S.T = maxT;
          S.playing = false;
          setPlaying(false);
        }

        const cyc = Math.min((S.totalCycles || 1) - 1, Math.floor(S.T / 60));
        if (cyc !== S.cycle) {
          S.cycle = cyc;
          Object.keys(S.slots).forEach((k) => unequipSlot(S, k));
          const q = videoQueueRef.current;
          if (useVideoQueueRef.current && q.length > 0) {
            const item = q[cyc % q.length];
            const nextLook: DollLook = { ...item.look, acc: [...item.look.acc] };
            S.look = nextLook;
            setLook(nextLook);
            const nextScene = item.sceneId;
            if (nextScene !== S.scene) {
              S.sceneFrom = S.mix < 1 ? S.sceneFrom : S.scene;
              S.scene = nextScene;
              S.mix = 0;
              setSceneIdx(nextScene);
            }
            addToast(`Cena ${cyc + 1}/${q.length}: ${SCENES[nextScene]?.short || ''}`, 'ok');
          } else {
            const nextLook = createRandomLook();
            S.look = nextLook;
            setLook({ ...nextLook });
            const nextScene = Math.floor(Math.random() * SCENES.length);
            S.sceneFrom = S.mix < 1 ? S.sceneFrom : S.scene;
            S.scene = nextScene;
            S.mix = 0;
            setSceneIdx(nextScene);
            addToast(`Ciclo ${cyc + 1}: novo look e cenário ✿`, 'ok');
          }
        }

        if (S.auto) {
          for (const ev of [
            { slot: 'hair', start: 7.0, dur: 2.2, from: 'top' as const, get: () => S.look.hair },
            { slot: 'top', start: 14.0, dur: 2.4, from: 'left' as const, get: () => S.look.top },
            {
              slot: 'bottom',
              start: 24.0,
              dur: 2.4,
              from: 'right' as const,
              get: () => S.look.bottom,
            },
            {
              slot: 'shoeL',
              start: 33.0,
              dur: 1.7,
              from: 'bottom' as const,
              get: () => S.look.shoes,
            },
            {
              slot: 'shoeR',
              start: 36.2,
              dur: 1.7,
              from: 'bottom' as const,
              get: () => S.look.shoes,
            },
            ...S.look.acc.map((accId, aIdx) => ({
              slot: PIECES[accId]?.slot || accId.replace('acc_', ''),
              start: 40.4 + aIdx * 1.4,
              dur: 1.2,
              from: (aIdx % 2 === 0 ? 'top' : 'right') as 'top' | 'right',
              get: () => (S.look.acc.includes(accId) ? accId : null),
            })),
          ]) {
            const t0 = cyc * 60 + ev.start;
            const key = `${cyc}:${ev.slot}`;
            const cur = S.slots[ev.slot];
            if (S.T >= t0 && (!cur || cur.key !== key)) {
              const id = ev.get();
              if (id) equipSlot(S, ev.slot, id, t0, ev.dur, ev.from, key);
              else if (cur && cur.key !== key) delete S.slots[ev.slot];
            }
          }
        }
      }

      if (S.mix < 1) S.mix = Math.min(1, S.mix + dt * 1.25);

      const pose = computePose(S, fmt, P.zoom);
      const jump = Math.abs(S.T - S.prevT) > 0.6;
      for (const k in S.slots) {
        const st = S.slots[k];
        const p = slotProgress(S, st);
        if (!jump && st.prevP < 1 && p >= 1 && !st.silent) {
          const m = partMatrix(S, pose, k);
          burstParticles(S, P.fuzz, m.x, m.y, 16, 'fuzz');
          audioEngine.attach(k);
        }
        st.prevP = p;
      }
      for (let i = S.ghosts.length - 1; i >= 0; i--) {
        if (S.T - S.ghosts[i].t0 > S.ghosts[i].dur) S.ghosts.splice(i, 1);
      }

      ambientAcc += dt;
      const interval = 0.42 / clamp(P.fuzz, 0.05, 2);
      if (P.fuzz > 0 && ambientAcc > interval) {
        ambientAcc = 0;
        spawnParticle(S, 'fuzz', rr(80, dim.W - 80), dim.H + 30, {
          c: pickS(PCOLS),
          vx: rr(-16, 16),
          vy: -rr(22, 52),
          gr: -4,
          s: rr(0.4, 0.9),
          max: rr(5, 9),
        });
      }

      const lt = S.T % 60;
      // Paper scraps confetti while scissors cut & paper unfolds
      if (S.auto && S.playing && lt < 2.6 && Math.random() < 0.25) {
        spawnParticle(S, 'confetti', dim.dollX + rr(-140, 140), dim.dollY - 140 + rr(-200, 120), {
          c: pickS(CONFETTI_COLORS),
          vx: rr(-90, 90),
          vy: rr(-60, 40),
          gr: 140,
          s: rr(0.55, 0.95),
          max: rr(1.1, 2.0),
        });
      }
      if (S.auto && S.playing && lt >= 4.2 && lt < 4.9 && unfoldConfettiFired !== S.cycle) {
        unfoldConfettiFired = S.cycle;
        for (let i = 0; i < 26; i++) {
          const a = Math.random() * TAU;
          const sp = rr(120, 360);
          spawnParticle(S, 'confetti', dim.dollX + rr(-80, 80), dim.dollY - 120, {
            c: pickS(CONFETTI_COLORS),
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp - 120,
            gr: 120,
            s: rr(0.75, 1.25),
            max: rr(1.8, 3.0),
          });
        }
      }
      if (gameModeRef.current === 'stage_show' && Math.random() < 0.35) {
        spawnParticle(S, 'confetti', rr(80, dim.W - 80), -20, {
          c: pickS(CONFETTI_COLORS),
          vx: rr(-40, 40),
          vy: rr(80, 180),
          gr: 30,
          s: rr(0.7, 1.2),
          max: rr(3.5, 6),
        });
      }
      if (lt >= 48.4 && S.playing) {
        if (finaleFired !== S.cycle) {
          finaleFired = S.cycle;
          audioEngine.tada();
          for (let i = 0; i < Math.round(42 * clamp(P.fuzz, 0, 2)); i++) {
            const a = Math.random() * TAU;
            const sp = rr(120, 420);
            spawnParticle(
              S,
              pickS(['confetti', 'confetti', 'heart', 'flower', 'star', 'pom']),
              dim.dollX + rr(-120, 120),
              dim.dollY - 120 + rr(-140, 140),
              {
                c: pickS(CONFETTI_COLORS),
                vx: Math.cos(a) * sp,
                vy: Math.sin(a) * sp - 140,
                gr: 110,
                s: rr(0.7, 1.3),
                max: rr(1.8, 3.4),
              }
            );
          }
        }
        sparkTimer += dt;
        if (sparkTimer > 0.25) {
          sparkTimer = 0;
          spawnParticle(
            S,
            pickS(['confetti', 'confetti', 'heart', 'flower', 'star', 'pom']),
            rr(140, dim.W - 140),
            -20,
            {
              c: pickS(CONFETTI_COLORS),
              vx: rr(-30, 30),
              vy: rr(90, 180),
              gr: 24,
              s: rr(0.65, 1.15),
              max: rr(3.5, 6),
            }
          );
        }
      }

      tickAcc += dt;
      if (tickAcc > 7.5) {
        tickAcc = 0;
        if (S.playing) audioEngine.tick();
      }

      updateParticles(S, dt);

      const canvas = stageCanvasRef.current;
      if (canvas && ovRef.current) {
        const ctx = canvas.getContext('2d', { alpha: false });
        if (ctx) {
          renderStageFrame(
            ctx,
            S,
            fmt,
            bgRef.current,
            ovRef.current,
            P,
            !exp.active && safeZonesRef.current,
            {
              gameMode: gameModeRef.current,
              altLook: altLookRef.current,
            }
          );
          if (exp.active) {
            exp.stepFrame(now, canvas);
          }
        }
      }

      uiTick += dt;
      if (uiTick > 0.1) {
        uiTick = 0;
        const maxT = (S.totalCycles || 1) * 60;
        setTimelineInfo({
          lt: S.T >= maxT ? 60 : S.T % 60,
          elapsed: realForT(S, S.T),
          total: S.dur,
          sceneIndex: sceneIndexAt(S.T >= maxT ? 59.9 : S.T % 60),
          cycle: S.cycle,
        });
      }
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [ready, addToast]);

  const seekTo = useCallback((T: number) => {
    const S = runtimeRef.current;
    const maxT = (S.totalCycles || 1) * 60;
    const safeT = clamp(T, 0, maxT);
    S.T = safeT;
    S.prevT = safeT;
    const cyc = Math.min((S.totalCycles || 1) - 1, Math.floor(safeT / 60));
    S.cycle = cyc;
    const q = videoQueueRef.current;
    if (useVideoQueueRef.current && q.length > 0) {
      const item = q[cyc % q.length];
      S.look = { ...item.look, acc: [...item.look.acc] };
      setLook(S.look);
      if (S.scene !== item.sceneId) {
        S.scene = item.sceneId;
        S.sceneFrom = item.sceneId;
        S.mix = 1;
        setSceneIdx(item.sceneId);
      }
    }
    S.realElapsed = realForT(S, safeT);
    rebuildTo(S, safeT);
    setTimelineInfo({
      lt: safeT >= maxT ? 60 : safeT % 60,
      elapsed: realForT(S, safeT),
      total: S.dur,
      sceneIndex: sceneIndexAt(safeT >= maxT ? 59.9 : safeT % 60),
      cycle: S.cycle,
    });
  }, []);

  const handleTogglePlay = () => {
    audioEngine.ensure();
    const S = runtimeRef.current;
    const maxT = (S.totalCycles || 1) * 60;
    if (!S.playing && S.T >= maxT) {
      seekTo(0);
    }
    S.playing = !S.playing;
    setPlaying(S.playing);
    audioEngine.click();
  };

  const handleRestart = () => {
    audioEngine.ensure();
    const S = runtimeRef.current;
    seekTo(0);
    S.cycle = 0;
    S.playing = true;
    setPlaying(true);
    audioEngine.whoosh();
    addToast('Sequência reiniciada ↺');
  };

  const handleNextScene = () => {
    audioEngine.ensure();
    const S = runtimeRef.current;
    const maxT = (S.totalCycles || 1) * 60;
    const lt = S.T >= maxT ? 59.9 : S.T % 60;
    const i = sceneIndexAt(lt);
    const ni = Math.min(SCENES_T.length - 1, i + 1);
    seekTo(S.cycle * 60 + SCENES_T[ni].t0 + 0.02);
    audioEngine.click();
  };

  const handlePrevScene = () => {
    audioEngine.ensure();
    const S = runtimeRef.current;
    const maxT = (S.totalCycles || 1) * 60;
    const lt = S.T >= maxT ? 59.9 : S.T % 60;
    const i = sceneIndexAt(lt);
    const pi = Math.max(0, lt - SCENES_T[i].t0 < 1.2 ? i - 1 : i);
    seekTo(S.cycle * 60 + SCENES_T[pi].t0 + 0.02);
    audioEngine.click();
  };

  const handleChoosePiece = (p: CrochetPiece) => {
    audioEngine.ensure();
    const S = runtimeRef.current;
    const key = (k: string) => `${S.cycle}:${k}`;
    const nextLook: DollLook = { ...S.look, acc: [...S.look.acc] };

    if (p.cat === 'acc' && p.slot) {
      const idx = nextLook.acc.indexOf(p.id);
      if (idx >= 0) {
        nextLook.acc.splice(idx, 1);
        unequipSlot(S, p.slot);
        audioEngine.pop(240);
      } else {
        nextLook.acc.push(p.id);
        equipSlot(S, p.slot, p.id, S.T, 1.3, 'top', key(p.slot));
        audioEngine.whoosh();
      }
    } else if (p.cat === 'shoes') {
      nextLook.shoes = p.id;
      equipSlot(S, 'shoeL', p.id, S.T, 1.5, 'bottom', key('shoeL'));
      equipSlot(S, 'shoeR', p.id, S.T + 0.5, 1.5, 'bottom', key('shoeR'));
      audioEngine.whoosh();
    } else {
      if (p.cat === 'hair') nextLook.hair = p.id;
      else if (p.cat === 'top') nextLook.top = p.id;
      else if (p.cat === 'bottom') nextLook.bottom = p.id;
      const from = p.cat === 'hair' ? 'top' : p.cat === 'bottom' ? 'right' : 'left';
      equipSlot(S, p.cat, p.id, S.T, 1.7, from, key(p.cat));
      audioEngine.whoosh();
    }

    S.look = nextLook;
    setLook(nextLook);
  };

  const handleRandomLook = () => {
    audioEngine.ensure();
    const S = runtimeRef.current;
    const nextLook = createRandomLook();
    S.look = nextLook;
    setLook(nextLook);

    const seq: Array<[string, string, 'left' | 'right' | 'top' | 'bottom']> = [
      ['hair', nextLook.hair, 'top'],
      ['top', nextLook.top, 'left'],
      ['bottom', nextLook.bottom, 'right'],
      ['shoeL', nextLook.shoes, 'bottom'],
      ['shoeR', nextLook.shoes, 'bottom'],
    ];
    nextLook.acc.forEach((a) => {
      const p = PIECES[a];
      if (p?.slot) seq.push([p.slot, a, 'top']);
    });
    Object.keys(S.slots).forEach((k) => {
      if (!seq.some((s) => s[0] === k)) unequipSlot(S, k);
    });
    seq.forEach((s, i) => {
      equipSlot(S, s[0], s[1], S.T + i * 0.32, 1.5, s[2], `${S.cycle}:${s[0]}`);
    });
    audioEngine.whoosh();
    addToast('Look aleatório montado 🎲', 'ok');
  };

  const handleCycleHair = () => {
    const i = PIECES_HAIR.indexOf(look.hair);
    const nextId = PIECES_HAIR[(i + 1) % PIECES_HAIR.length];
    handleChoosePiece(PIECES[nextId]);
  };

  const handleSwapClothes = () => {
    audioEngine.ensure();
    const S = runtimeRef.current;
    const nextLook: DollLook = {
      ...S.look,
      top: pickR(PIECES_TOP),
      bottom: pickR(PIECES_BOTTOM),
      shoes: pickR(PIECES_SHOES),
    };
    S.look = nextLook;
    setLook(nextLook);
    equipSlot(S, 'top', nextLook.top, S.T, 1.7, 'left', `${S.cycle}:top`);
    equipSlot(S, 'bottom', nextLook.bottom, S.T + 0.3, 1.7, 'right', `${S.cycle}:bottom`);
    equipSlot(S, 'shoeL', nextLook.shoes, S.T + 0.6, 1.5, 'bottom', `${S.cycle}:shoeL`);
    equipSlot(S, 'shoeR', nextLook.shoes, S.T + 1.1, 1.5, 'bottom', `${S.cycle}:shoeR`);
    audioEngine.whoosh();
    addToast('Roupas trocadas 🧶', 'ok');
  };

  const handleSameThemeRandomLook = () => {
    audioEngine.ensure();
    const S = runtimeRef.current;
    const paper = S.look.paper || 'crochet';
    const nextLook = createThemedRandomLook({
      paper,
      dollBase: S.look.dollBase || 'classic',
      keepDollBase: sameThemeKeepDoll,
      pet: S.look.pet || 'capybara',
      keepPet: false,
    });
    S.look = nextLook;
    setLook(nextLook);

    const seq: Array<[string, string, 'left' | 'right' | 'top' | 'bottom']> = [
      ['hair', nextLook.hair, 'top'],
      ['top', nextLook.top, 'left'],
      ['bottom', nextLook.bottom, 'right'],
      ['shoeL', nextLook.shoes, 'bottom'],
      ['shoeR', nextLook.shoes, 'bottom'],
    ];
    nextLook.acc.forEach((a) => {
      const p = PIECES[a];
      if (p?.slot) seq.push([p.slot, a, 'top']);
    });
    Object.keys(S.slots).forEach((k) => {
      if (!seq.some((s) => s[0] === k)) unequipSlot(S, k);
    });
    seq.forEach((s, i) => {
      equipSlot(S, s[0], s[1], S.T + i * 0.25, 1.3, s[2], `${S.cycle}:${s[0]}`);
    });
    const paperLabel = PAPER_TYPES.find((p) => p.id === paper)?.name || paper;
    audioEngine.whoosh();
    addToast(`Novo look (${paperLabel}) no mesmo cenário ✿`, 'ok');
  };

  const handleAddSceneToVideo = (targetSceneId: number) => {
    audioEngine.ensure();
    const paper = look.paper || 'crochet';
    const blockLook: DollLook =
      videoQueue.length === 0
        ? { ...look, acc: [...look.acc] }
        : createThemedRandomLook({
            paper,
            dollBase: look.dollBase || 'classic',
            keepDollBase: sameThemeKeepDoll,
          });
    const item: VideoSceneBlock = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      sceneId: targetSceneId,
      look: blockLook,
    };
    setVideoQueue((prev) => [...prev, item]);
    setUseVideoQueue(true);
    audioEngine.pop(420);
    addToast(`Cena "${SCENES[targetSceneId]?.short}" adicionada ao vídeo ✿`, 'ok');
  };

  const handleGenerateSameThemeSeries = (count = sameThemeCount) => {
    audioEngine.ensure();
    const paper = look.paper || 'crochet';
    const fixedScene = sceneIdx;
    const blocks: VideoSceneBlock[] = [];
    for (let i = 0; i < count; i++) {
      blocks.push({
        id: `${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
        sceneId: fixedScene,
        look: createThemedRandomLook({
          paper,
          dollBase: look.dollBase || 'classic',
          keepDollBase: sameThemeKeepDoll,
        }),
      });
    }
    videoQueueRef.current = blocks;
    useVideoQueueRef.current = true;
    setVideoQueue(blocks);
    setUseVideoQueue(true);

    const S = runtimeRef.current;
    S.cycleDur = blockDuration;
    S.totalCycles = blocks.length;
    S.dur = blocks.length * blockDuration;
    S.auto = true;
    setAutoMode(true);
    setGameMode('parade');
    seekTo(0);
    S.playing = true;
    setPlaying(true);

    const paperLabel = PAPER_TYPES.find((p) => p.id === paper)?.name || paper;
    audioEngine.tada();
    addToast(
      `${count} bonecas geradas em ${paperLabel} (${SCENES[fixedScene]?.short}) ✿`,
      'ok'
    );
  };

  const handleRemoveVideoScene = (id: string) => {
    setVideoQueue((prev) => {
      const next = prev.filter((item) => item.id !== id);
      if (next.length === 0) setUseVideoQueue(false);
      return next;
    });
  };

  const handleMoveVideoScene = (idx: number, dir: -1 | 1) => {
    setVideoQueue((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const next = prev.slice();
      const [moved] = next.splice(idx, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  const handleRandomizeBlockLook = (id: string) => {
    audioEngine.ensure();
    const paper = look.paper || 'crochet';
    setVideoQueue((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              look: createThemedRandomLook({
                paper,
                dollBase: look.dollBase || 'classic',
                keepDollBase: sameThemeKeepDoll,
              }),
            }
          : item
      )
    );
    audioEngine.pop(380);
  };

  const handleSelectScene = (id: number) => {
    audioEngine.ensure();
    const S = runtimeRef.current;
    if (id === S.scene && S.mix >= 1) return;
    S.sceneFrom = S.mix < 1 ? S.sceneFrom : S.scene;
    S.scene = id;
    S.mix = 0;
    setSceneIdx(id);
    audioEngine.click();
    addToast(`Cenário: ${SCENES[id].name}`);
  };

  const handleSelectOpeningStyle = (style: OpeningStyleId, preview = true) => {
    audioEngine.ensure();
    setOpeningStyle(style);
    const S = runtimeRef.current;
    S.openingStyle = style;
    if (preview) {
      S.auto = true;
      setAutoMode(true);
      setGameMode('parade');
      seekTo(S.cycle * 60);
      S.playing = true;
      setPlaying(true);
      audioEngine.whoosh();
    }
    const meta = OPENING_STYLES.find((o) => o.id === style);
    addToast(`Abertura: ${meta?.name || style}`, 'ok');
  };

  const handleStartExport = async () => {
    const canvas = stageCanvasRef.current;
    if (!canvas || studioMode !== 'video') {
      setStudioMode('video');
      addToast('Abrindo o estúdio de vídeo para iniciar a gravação', 'warn');
      return;
    }
    const S = runtimeRef.current;
    const isPlaylist = useVideoQueue && videoQueue.length > 0;
    const exportDur = isPlaylist ? videoQueue.length * blockDuration : duration;
    S.cycleDur = isPlaylist ? blockDuration : duration <= 60 ? duration : 60;
    S.totalCycles = isPlaylist
      ? videoQueue.length
      : duration <= 60
      ? 1
      : Math.ceil(duration / 60);
    S.dur = exportDur;
    S.auto = true;
    setAutoMode(true);
    seekTo(0);
    S.cycle = 0;
    S.playing = true;
    setPlaying(true);

    await exporterRef.current.startExport({
      canvas,
      format,
      fps,
      duration: exportDur,
      includeMusic,
      onProgress: setExportProgress,
      onComplete: (res) => {
        setExportResult(res);
        audioEngine.tada();
        addToast('Exportação concluída ✿', 'ok');
      },
      onError: (msg) => {
        setExportProgress({
          active: false,
          progress: 0,
          title: '',
          subtitle: '',
          meta: '',
        });
        addToast(msg, 'err');
      },
    });
  };

  const handleUploadMusic = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ok = await audioEngine.loadCustomMusic(file);
    if (ok) {
      setMusicDesc(`Tocando em loop: ${file.name}`);
      addToast('Música importada com sucesso ♪', 'ok');
    } else {
      addToast('Não foi possível decodificar esse áudio', 'err');
    }
  };

  const burstConfetti = useCallback((count = 28) => {
    const S = runtimeRef.current;
    const dim = getStageDimensions(formatRef.current);
    for (let i = 0; i < count; i++) {
      const a = Math.random() * TAU;
      const sp = rr(120, 380);
      spawnParticle(S, 'confetti', dim.dollX + rr(-80, 80), dim.dollY - 110, {
        c: pickS(CONFETTI_COLORS),
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 140,
        gr: 120,
        s: rr(0.75, 1.3),
        max: rr(1.8, 3.2),
      });
    }
  }, []);

  const applyInstantFullLook = useCallback(
    (nextLook: DollLook, toastText?: string) => {
      audioEngine.ensure();
      const S = runtimeRef.current;
      S.look = nextLook;
      setLook(nextLook);
      const seq: Array<[string, string, 'left' | 'right' | 'top' | 'bottom']> = [
        ['hair', nextLook.hair, 'top'],
        ['top', nextLook.top, 'left'],
        ['bottom', nextLook.bottom, 'right'],
        ['shoeL', nextLook.shoes, 'bottom'],
        ['shoeR', nextLook.shoes, 'bottom'],
      ];
      nextLook.acc.forEach((a) => {
        const p = PIECES[a];
        if (p?.slot) seq.push([p.slot, a, 'top']);
      });
      Object.keys(S.slots).forEach((k) => {
        if (!seq.some((s) => s[0] === k)) unequipSlot(S, k);
      });
      seq.forEach((s, i) => {
        equipSlot(S, s[0], s[1], S.T + i * 0.14, 1.15, s[2], `${S.cycle}:${s[0]}`);
      });
      burstConfetti(32);
      audioEngine.tada();
      if (toastText) addToast(toastText, 'ok');
    },
    [addToast, burstConfetti]
  );

  const handleSelectGameMode = (mode: GameModeId) => {
    audioEngine.ensure();
    setGameMode(mode);
    const S = runtimeRef.current;
    if (mode === 'parade') {
      S.auto = true;
      setAutoMode(true);
      seekTo(0);
      S.playing = true;
      setPlaying(true);
    } else if (mode === 'free') {
      S.auto = false;
      setAutoMode(false);
      seekTo(49);
    } else if (mode === 'stage_show') {
      S.auto = false;
      setAutoMode(false);
      const nextLook: DollLook = { ...S.look, pose: 'dancing' };
      S.look = nextLook;
      setLook(nextLook);
      seekTo(49);
      burstConfetti(36);
    } else if (mode === 'roulette') {
      S.auto = false;
      setAutoMode(false);
      seekTo(49);
      const rndLook = createRandomLook(true);
      const rndScene = Math.floor(Math.random() * SCENES.length);
      handleSelectScene(rndScene);
      applyInstantFullLook(rndLook, 'Roleta girou! Novo combo sorteado');
    } else if (mode === 'blind_box') {
      S.auto = false;
      setAutoMode(false);
      seekTo(49);
      const rndLook = createRandomLook(true);
      applyInstantFullLook(rndLook, 'Caixa Surpresa aberta!');
    } else if (mode === 'mystery') {
      S.auto = false;
      setAutoMode(false);
      setMysteryRevealed({});
      Object.keys(S.slots).forEach((k) => unequipSlot(S, k));
      seekTo(10);
    } else if (mode === 'battle') {
      setAltLook(createRandomLook(true));
      setBattleVotes({ a: 0, b: 0 });
    }
    audioEngine.click();
  };

  const handleSetDollBase = (dollBase: DollBaseId) => {
    audioEngine.ensure();
    const S = runtimeRef.current;
    const nextLook = { ...S.look, dollBase };
    S.look = nextLook;
    setLook(nextLook);
    audioEngine.pop(360);
  };

  const handleSetPaper = (paper: PaperTypeId) => {
    audioEngine.ensure();
    const S = runtimeRef.current;
    const nextLook = { ...S.look, paper };
    S.look = nextLook;
    setLook(nextLook);
    audioEngine.click();
  };

  const handleSetPet = (pet: PetId) => {
    audioEngine.ensure();
    const S = runtimeRef.current;
    const nextLook = { ...S.look, pet };
    S.look = nextLook;
    setLook(nextLook);
    audioEngine.pop(420);
  };

  const handleSetPose = (pose: ExpressionPoseId) => {
    audioEngine.ensure();
    const S = runtimeRef.current;
    const nextLook = { ...S.look, pose };
    S.look = nextLook;
    setLook(nextLook);
    audioEngine.click();
  };

  const handleSaveToCollection = () => {
    const entry: SavedDollEntry = {
      id: `${Date.now()}`,
      name: saveDollName.trim() || `Boneca #${savedDolls.length + 1}`,
      look: { ...look, acc: [...look.acc] },
      scene: sceneIdx,
      savedAt: Date.now(),
    };
    const next = [entry, ...savedDolls].slice(0, 24);
    setSavedDolls(next);
    setSaveDollName('');
    try {
      localStorage.setItem(COLLECTION_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
    burstConfetti(22);
    addToast(`Salva na coleção: ${entry.name}`, 'ok');
  };

  const handleLoadFromCollection = (entry: SavedDollEntry) => {
    handleSelectScene(entry.scene);
    applyInstantFullLook(entry.look, `Carregada: ${entry.name}`);
  };

  const handleDeleteFromCollection = (id: string) => {
    const next = savedDolls.filter((d) => d.id !== id);
    setSavedDolls(next);
    try {
      localStorage.setItem(COLLECTION_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const isPieceActive = (p: CrochetPiece) => {
    if (p.cat === 'acc') return look.acc.includes(p.id);
    if (p.cat === 'shoes') return look.shoes === p.id;
    if (p.cat === 'hair') return look.hair === p.id;
    if (p.cat === 'top') return look.top === p.id;
    return look.bottom === p.id;
  };

  const filteredPieces = useMemo(() => {
    const q = wardrobeSearch.trim().toLowerCase();
    return Object.values(PIECES).filter((p) => {
      if (p.cat !== wardrobeCat) return false;
      if (!q) return true;
      return p.name.toLowerCase().includes(q) || p.sub.toLowerCase().includes(q);
    });
  }, [wardrobeCat, wardrobeSearch]);

  const sceneTags = useMemo(
    () => ['Todos', ...Array.from(new Set(SCENES.map((s) => s.tag)))],
    []
  );

  const filteredScenes = useMemo(
    () =>
      sceneTagFilter === 'Todos'
        ? SCENES
        : SCENES.filter((s) => s.tag === sceneTagFilter),
    [sceneTagFilter]
  );

  const stageDims = getStageDimensions(format);

  if (!ready) {
    return (
      <div className="min-h-screen bg-[#1C1411] grid place-items-center p-6">
        <div className="flex flex-col items-center gap-4 text-center max-w-sm">
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[#E0A32E] to-[#C4623C] grid place-items-center text-3xl text-[#2E1A11] shadow-xl animate-spin">
            ✿
          </div>
          <h2 className="font-display text-2xl font-bold text-[#F8EDDC]">
            Enrolando os novelos…
          </h2>
          <p className="text-sm text-[#C6A987]">{loadText}</p>
          <div className="w-60 h-2.5 rounded-full bg-[#32241D] overflow-hidden border border-[#4D372C]">
            <div
              className="h-full bg-gradient-to-r from-[#C4623C] to-[#E0A32E] transition-all duration-300"
              style={{ width: `${loadProgress}%` }}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#1C1411] text-[#F7ECE0] flex flex-col">
      {/* Top Bar Contract: 3 zones separated cleanly */}
      {!exportProgress.active && (
        <header className="sticky top-0 z-30 bg-[#1C1411]/95 backdrop-blur-md border-b border-[#3B2B22]">
          <div className="max-w-[1600px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
            <span className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#F8EDDC] whitespace-nowrap shrink-0">
              Crochet Doll Studio
            </span>

            <nav className="flex items-center gap-6 text-sm font-semibold">
              <button
                type="button"
                onClick={() => setStudioMode('video')}
                className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  studioMode === 'video'
                    ? 'border-[#E0A32E] text-[#F8EDDC]'
                    : 'border-transparent text-[#B59879] hover:text-[#F8EDDC]'
                }`}
              >
                Estúdio de Vídeo
              </button>
              <button
                type="button"
                onClick={() => setStudioMode('thumbnail')}
                className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  studioMode === 'thumbnail'
                    ? 'border-[#E0A32E] text-[#F8EDDC]'
                    : 'border-transparent text-[#B59879] hover:text-[#F8EDDC]'
                }`}
              >
                Thumbnails Alta CTR
              </button>
            </nav>

            <div className="flex items-center shrink-0">
              {studioMode === 'video' ? (
                <button
                  type="button"
                  onClick={handleStartExport}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-bold rounded-lg bg-[#E0A32E] hover:bg-[#ebb13e] text-[#24160E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Film className="w-4 h-4" />
                  Exportar Vídeo
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setStudioMode('video')}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-bold rounded-lg bg-[#C4623C] hover:bg-[#d36d45] text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Play className="w-4 h-4" />
                  Voltar ao Vídeo
                </button>
              )}
            </div>
          </div>
        </header>
      )}

      {/* Main Workspace */}
      <main className="flex-1 max-w-[1600px] w-full mx-auto px-4 sm:px-6 py-5">
        {studioMode === 'thumbnail' ? (
          <ThumbnailStudio
            look={look}
            channelTitle={channelTitle}
            onRandomizeMainLook={handleRandomLook}
            onToast={addToast}
          />
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_410px] gap-6 items-start">
            {/* Left Stage Column */}
            <section className="flex flex-col gap-4 min-w-0">
              {/* Stage Toolbar */}
              {!exportProgress.active && (
                <div className="flex flex-wrap items-center justify-between gap-3 bg-[#251B16] border border-[#3E2D24] rounded-xl px-4 py-2.5">
                  <div className="flex items-center gap-1 p-1 bg-[#1C1411] rounded-lg border border-[#3B2B22]">
                    <button
                      type="button"
                      onClick={() => setFormat('16:9')}
                      className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        format === '16:9'
                          ? 'bg-[#E0A32E] text-[#24160E]'
                          : 'text-[#C6A987] hover:text-[#F8EDDC]'
                      }`}
                    >
                      <Monitor className="w-3.5 h-3.5" />
                      YouTube Kids 1920×1080
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormat('9:16')}
                      className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        format === '9:16'
                          ? 'bg-[#E0A32E] text-[#24160E]'
                          : 'text-[#C6A987] hover:text-[#F8EDDC]'
                      }`}
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                      Shorts 1080×1920
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowSafeZones((v) => !v)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        showSafeZones
                          ? 'bg-[#3A2A22] border-[#E0A32E] text-[#F8EDDC]'
                          : 'bg-[#1C1411] border-[#3E2D24] text-[#C6A987] hover:text-[#F8EDDC]'
                      }`}
                    >
                      <Layers className="w-3.5 h-3.5" />
                      Margens Seguras
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const next = !soundOn;
                        setSoundOn(next);
                        audioEngine.setEnabled(next);
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        soundOn
                          ? 'bg-[#3A2A22] border-[#563F33] text-[#F8EDDC]'
                          : 'bg-[#1C1411] border-[#3E2D24] text-[#9E8468]'
                      }`}
                    >
                      {soundOn ? <Volume2 className="w-3.5 h-3.5 text-[#E0A32E]" /> : <VolumeX className="w-3.5 h-3.5" />}
                      {soundOn ? 'Som ligado' : 'Sem som'}
                    </button>

                    <button
                      type="button"
                      onClick={() => setStudioMode('thumbnail')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#C4623C] hover:bg-[#d36d45] text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <ImageIcon className="w-3.5 h-3.5" />
                      Criar Thumbnail
                    </button>
                  </div>
                </div>
              )}

              {/* 10 Game Modes Strip */}
              {!exportProgress.active && (
                <div className="bg-[#251B16] border border-[#3E2D24] rounded-xl p-2.5 flex flex-col gap-2.5">
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                    {GAME_MODES.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => handleSelectGameMode(m.id)}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                          gameMode === m.id
                            ? 'bg-[#C4623C] text-white'
                            : 'bg-[#1C1411] text-[#C6A987] hover:text-[#F8EDDC]'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>

                  {/* Interactive Contextual Bar for Special Modes */}
                  {gameMode === 'roulette' && (
                    <div className="flex items-center justify-between gap-3 px-2 pt-1 border-t border-[#382921]">
                      <span className="text-xs text-[#C6A987]">
                        Sorteia boneca, cabelo, roupa, papel, pet e cenário aleatórios
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const rnd = createRandomLook(true);
                          handleSelectScene(Math.floor(Math.random() * SCENES.length));
                          applyInstantFullLook(rnd, 'Novo combo sorteado pela roleta');
                        }}
                        className="px-3.5 py-1.5 text-xs font-bold rounded-lg bg-[#E0A32E] hover:bg-[#ebb13e] text-[#24160E] whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Girar Roleta Agora
                      </button>
                    </div>
                  )}

                  {gameMode === 'blind_box' && (
                    <div className="flex items-center justify-between gap-3 px-2 pt-1 border-t border-[#382921]">
                      <span className="text-xs text-[#C6A987]">
                        Abra uma caixinha surpresa com edição rara + confetes
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const rnd = createRandomLook(true);
                          applyInstantFullLook(rnd, 'Caixa Surpresa desbloqueada');
                        }}
                        className="px-3.5 py-1.5 text-xs font-bold rounded-lg bg-[#EC4899] hover:bg-[#f464ab] text-white whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Abrir Nova Caixa Surpresa
                      </button>
                    </div>
                  )}

                  {gameMode === 'battle' && (
                    <div className="flex flex-wrap items-center justify-between gap-2 px-2 pt-1 border-t border-[#382921]">
                      <div className="flex items-center gap-2 text-xs font-bold">
                        <button
                          type="button"
                          onClick={() => {
                            setBattleVotes((v) => ({ ...v, a: v.a + 1 }));
                            burstConfetti(16);
                          }}
                          className="px-3 py-1 rounded-md bg-[#2E6B78] text-white cursor-pointer tabular-nums"
                        >
                          Votar Look A ({battleVotes.a})
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setBattleVotes((v) => ({ ...v, b: v.b + 1 }));
                            burstConfetti(16);
                          }}
                          className="px-3 py-1 rounded-md bg-[#C4623C] text-white cursor-pointer tabular-nums"
                        >
                          Votar Look B ({battleVotes.b})
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => setAltLook(createRandomLook(true))}
                        className="px-3 py-1 text-xs font-semibold rounded-md bg-[#3A2A22] text-[#F8EDDC] cursor-pointer"
                      >
                        Sortear Desafiante B
                      </button>
                    </div>
                  )}

                  {gameMode === 'mystery' && (
                    <div className="flex flex-wrap items-center gap-2 px-2 pt-1 border-t border-[#382921]">
                      {(
                        [
                          ['hair', 'Cabelo ?', PIECES_HAIR, 'top'],
                          ['top', 'Blusa ?', PIECES_TOP, 'left'],
                          ['bottom', 'Parte Baixo ?', PIECES_BOTTOM, 'right'],
                          ['shoes', 'Sapato ?', PIECES_SHOES, 'bottom'],
                          ['acc', 'Acessório ?', PIECES_ACC, 'top'],
                        ] as const
                      ).map(([slotKey, label, pool, fromDir]) => {
                        const revealed = !!mysteryRevealed[slotKey];
                        return (
                          <button
                            key={slotKey}
                            type="button"
                            onClick={() => {
                              const pieceId = pickR(pool as string[]);
                              const piece = PIECES[pieceId];
                              if (piece) handleChoosePiece(piece);
                              else {
                                equipSlot(runtimeRef.current, slotKey, pieceId, runtimeRef.current.T, 1.3, fromDir);
                              }
                              setMysteryRevealed((prev) => ({ ...prev, [slotKey]: true }));
                              burstConfetti(14);
                            }}
                            className={`px-3 py-1.5 text-xs font-bold rounded-lg border cursor-pointer ${
                              revealed
                                ? 'bg-[#3A2A22] border-[#E0A32E] text-[#F8EDDC]'
                                : 'bg-[#6D28D9] border-[#A78BFA] text-white'
                            }`}
                          >
                            {revealed ? `✓ ${label.replace(' ?', '')}` : label}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {gameMode === 'color_challenge' && (
                    <div className="flex flex-wrap items-center gap-2 px-2 pt-1 border-t border-[#382921]">
                      <span className="text-xs font-semibold text-[#C6A987]">Tema do Desafio:</span>
                      {COLOR_CHALLENGES.map((ch) => (
                        <button
                          key={ch.id}
                          type="button"
                          onClick={() => {
                            const nextLook: DollLook = {
                              ...look,
                              hair: ch.hair,
                              top: ch.top,
                              bottom: ch.bottom,
                              shoes: ch.shoes,
                              paper: ch.paper,
                            };
                            applyInstantFullLook(nextLook, `Desafio ${ch.label} aplicado`);
                          }}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#1C1411] hover:bg-[#35261F] border border-[#3E2D24] text-xs font-semibold text-[#F8EDDC] cursor-pointer"
                        >
                          <span
                            className="w-3 h-3 rounded-full"
                            style={{ backgroundColor: ch.hex }}
                          />
                          {ch.label}
                        </button>
                      ))}
                    </div>
                  )}

                  {gameMode === 'collection' && (
                    <div className="flex flex-wrap items-center gap-2 px-2 pt-1 border-t border-[#382921]">
                      <input
                        type="text"
                        value={saveDollName}
                        onChange={(e) => setSaveDollName(e.target.value)}
                        placeholder="Nome da boneca…"
                        className="px-2.5 py-1 text-xs rounded-md bg-[#1C1411] border border-[#3E2D24] text-[#F8EDDC] w-40"
                      />
                      <button
                        type="button"
                        onClick={handleSaveToCollection}
                        className="px-3 py-1 text-xs font-bold rounded-md bg-[#E0A32E] text-[#24160E] cursor-pointer"
                      >
                        Salvar Boneca Atual
                      </button>
                      <div className="flex items-center gap-1.5 overflow-x-auto">
                        {savedDolls.map((sd) => (
                          <div
                            key={sd.id}
                            className="inline-flex items-center gap-1 bg-[#1C1411] border border-[#3E2D24] rounded-md px-2 py-1 text-xs"
                          >
                            <button
                              type="button"
                              onClick={() => handleLoadFromCollection(sd)}
                              className="font-semibold text-[#F8EDDC] hover:text-[#E0A32E] cursor-pointer whitespace-nowrap"
                            >
                              {sd.name}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteFromCollection(sd.id)}
                              className="text-[#9E8468] hover:text-[#EF4444] cursor-pointer"
                              aria-label="Excluir boneca"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Canvas Stage */}
              <div className="flex justify-center items-center bg-[#140E0C] border border-[#3B2A21] rounded-2xl p-3 sm:p-5">
                <div
                  className={`relative overflow-hidden rounded-xl shadow-2xl border border-[#543D31] bg-[#F6E7CE] ${
                    format === '16:9'
                      ? 'w-full max-w-[1040px] aspect-video'
                      : 'h-[min(70vh,760px)] aspect-[9/16]'
                  }`}
                >
                  <canvas
                    ref={stageCanvasRef}
                    width={stageDims.W}
                    height={stageDims.H}
                    className="block w-full h-full object-contain"
                  />
                  {exportProgress.active && (
                    <div className="absolute top-3 left-3 bg-[#DC2626] text-white text-xs font-bold px-3 py-1 rounded-md tracking-wider">
                      REC
                    </div>
                  )}
                </div>
              </div>

              {/* Timeline & Transport Controls */}
              {!exportProgress.active && (
                <div className="bg-[#251B16] border border-[#3E2D24] rounded-xl p-4 flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#C6A987]">
                    <div className="flex items-center gap-2 tabular-nums">
                      <span className="font-bold text-[#F8EDDC]">
                        {fmtTime(timelineInfo.elapsed)}
                      </span>
                      <span aria-hidden="true">/</span>
                      <span>{fmtTime(timelineInfo.total)}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {stageDims.W} × {stageDims.H} ({format})
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-[#E8D5BC]">
                        Cena {timelineInfo.sceneIndex + 1}: {SCENES_T[timelineInfo.sceneIndex].n}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {useVideoQueue && videoQueue.length > 0
                          ? `Bloco ${Math.min(videoQueue.length, timelineInfo.cycle + 1)}/${videoQueue.length}`
                          : `Look ${timelineInfo.cycle + 1}`}
                      </span>
                    </div>
                  </div>

                  <input
                    type="range"
                    min={0}
                    max={useVideoQueue && videoQueue.length > 1 ? videoQueue.length * 60 : 60}
                    step={0.05}
                    value={
                      useVideoQueue && videoQueue.length > 1
                        ? timelineInfo.cycle * 60 + timelineInfo.lt
                        : timelineInfo.lt
                    }
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      if (useVideoQueue && videoQueue.length > 1) {
                        seekTo(v);
                      } else {
                        const S = runtimeRef.current;
                        seekTo(S.cycle * 60 + v);
                      }
                    }}
                    aria-label="Linha do tempo"
                    className="studio-range"
                  />

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleTogglePlay}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg bg-[#C4623C] hover:bg-[#d36d45] text-white cursor-pointer whitespace-nowrap shrink-0"
                      >
                        {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                        {playing ? 'Pausar' : 'Reproduzir'}
                      </button>
                      <button
                        type="button"
                        onClick={handlePrevScene}
                        className="p-2 rounded-lg bg-[#1C1411] hover:bg-[#35261F] border border-[#3E2D24] text-[#E8D5BC] cursor-pointer"
                        title="Cena anterior"
                      >
                        <SkipBack className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={handleNextScene}
                        className="p-2 rounded-lg bg-[#1C1411] hover:bg-[#35261F] border border-[#3E2D24] text-[#E8D5BC] cursor-pointer"
                        title="Próxima cena"
                      >
                        <SkipForward className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={handleRestart}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-[#1C1411] hover:bg-[#35261F] border border-[#3E2D24] text-[#E8D5BC] cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Reiniciar
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        const next = !autoMode;
                        setAutoMode(next);
                        runtimeRef.current.auto = next;
                        audioEngine.click();
                      }}
                      className={`px-3 py-2 text-xs font-semibold rounded-lg border cursor-pointer whitespace-nowrap shrink-0 ${
                        autoMode
                          ? 'bg-[#3A2A22] border-[#E0A32E] text-[#F8EDDC]'
                          : 'bg-[#1C1411] border-[#3E2D24] text-[#9E8468]'
                      }`}
                    >
                      {autoMode ? 'Sequência Automática: Ligada' : 'Sequência Automática: Livre'}
                    </button>
                  </div>

                  {/* Scene chapter pills */}
                  <div className="flex flex-wrap gap-1.5 pt-1 border-t border-[#382921]">
                    {SCENES_T.map((sc, i) => (
                      <button
                        key={sc.n}
                        type="button"
                        onClick={() => {
                          audioEngine.ensure();
                          seekTo(runtimeRef.current.cycle * 60 + sc.t0 + 0.02);
                          audioEngine.click();
                        }}
                        className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                          timelineInfo.sceneIndex === i
                            ? 'bg-[#C4623C] text-white'
                            : 'bg-[#1C1411] text-[#B59879] hover:text-[#F8EDDC]'
                        }`}
                      >
                        {i + 1}. {sc.n}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* Right Studio Inspector Panel */}
            {!exportProgress.active && (
              <aside className="bg-[#251B16] border border-[#3E2D24] rounded-2xl overflow-hidden flex flex-col xl:max-h-[calc(100vh-116px)]">
                {/* Inspector Tabs */}
                <div className="grid grid-cols-5 border-b border-[#3E2D24] bg-[#1E1512]">
                  {(
                    [
                      ['wardrobe', 'Roupas', Sparkles],
                      ['doll', 'Boneca', Brush],
                      ['scene', 'Cenários', Layers],
                      ['studio', 'Ajustes', Sliders],
                      ['export', 'Exportar', Film],
                    ] as Array<[InspectorTab, string, React.ComponentType<{ className?: string }>]>
                  ).map(([id, label, Icon]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setInspectorTab(id)}
                      className={`flex flex-col items-center justify-center gap-1 py-3 px-1 text-[11px] font-semibold border-b-2 transition-colors cursor-pointer ${
                        inspectorTab === id
                          ? 'border-[#E0A32E] text-[#F8EDDC] bg-[#251B16]'
                          : 'border-transparent text-[#9E8468] hover:text-[#E8D5BC]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span className="truncate max-w-full">{label}</span>
                    </button>
                  ))}
                </div>

                {/* Inspector Content */}
                <div className="p-4 overflow-y-auto flex-1 flex flex-col gap-4">
                  {inspectorTab === 'wardrobe' && (
                    <>
                      <div className="flex flex-wrap gap-1.5">
                        {PIECE_TABS.map(([cat, label]) => (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => {
                              setWardrobeCat(cat);
                              audioEngine.click();
                            }}
                            className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg cursor-pointer transition-colors whitespace-nowrap ${
                              wardrobeCat === cat
                                ? 'bg-[#E0A32E] text-[#24160E]'
                                : 'bg-[#1C1411] text-[#C6A987] hover:text-[#F8EDDC]'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>

                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-[#9E8468] absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={wardrobeSearch}
                          onChange={(e) => setWardrobeSearch(e.target.value)}
                          placeholder="Buscar peça (ex: quimono, galáxia, asas…)"
                          className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg bg-[#1C1411] border border-[#3B2B22] text-[#F8EDDC] focus:outline-none focus:border-[#E0A32E]"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        {filteredPieces.map((p) => {
                          const active = isPieceActive(p);
                          return (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => handleChoosePiece(p)}
                              className={`flex items-center gap-2.5 p-2 rounded-xl border text-left transition-colors cursor-pointer ${
                                active
                                  ? 'bg-[#3C2920] border-[#E0A32E]'
                                  : 'bg-[#1C1411] border-[#3B2B22] hover:border-[#634839]'
                              }`}
                            >
                              <div className="w-11 h-11 rounded-lg bg-[#2A1E18] shrink-0 grid place-items-center overflow-hidden">
                                {pieceThumbs[p.id] && (
                                  <img
                                    src={pieceThumbs[p.id]}
                                    alt={p.name}
                                    className="w-10 h-10 object-contain"
                                    referrerPolicy="no-referrer"
                                  />
                                )}
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-[#F8EDDC] truncate">
                                  {p.name}
                                </div>
                                <div className="text-[10px] text-[#B59879] truncate">
                                  {p.sub}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#3B2B22]">
                        <button
                          type="button"
                          onClick={handleSameThemeRandomLook}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-bold rounded-lg bg-[#E0A32E] hover:bg-[#ebb13e] text-[#24160E] cursor-pointer"
                          title="Sortear outro look mantendo a mesma textura e o mesmo cenário"
                        >
                          <Shuffle className="w-3.5 h-3.5" />
                          Mesmo Tema
                        </button>
                        <button
                          type="button"
                          onClick={handleRandomLook}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-bold rounded-lg bg-[#D98A93] hover:bg-[#e39aa3] text-[#2B1216] cursor-pointer"
                        >
                          <Shuffle className="w-3.5 h-3.5" />
                          Tudo Aleatório
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={handleCycleHair}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg bg-[#3A2A22] hover:bg-[#4B362C] text-[#F8EDDC] cursor-pointer"
                        >
                          Trocar Cabelo
                        </button>
                        <button
                          type="button"
                          onClick={handleSwapClothes}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg bg-[#2E6B78] hover:bg-[#377c8b] text-white cursor-pointer"
                        >
                          Trocar Roupas
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleGenerateSameThemeSeries(sameThemeCount)}
                        className="w-full py-2.5 px-3 text-xs font-bold rounded-lg bg-[#C4623C] hover:bg-[#d36d45] text-white cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        Gerar Vídeo: {sameThemeCount} Bonecas (Mesmo Tema & Cenário)
                      </button>
                    </>
                  )}

                  {inspectorTab === 'doll' && (
                    <>
                      <div>
                        <h3 className="text-xs font-bold text-[#F8EDDC] mb-2">
                          Bonecas ({DOLL_BASES.length})
                        </h3>
                        <div className="grid grid-cols-2 gap-2">
                          {DOLL_BASES.map((b) => (
                            <button
                              key={b.id}
                              type="button"
                              onClick={() => handleSetDollBase(b.id)}
                              className={`flex items-center gap-2 p-2 rounded-lg border text-left cursor-pointer ${
                                (look.dollBase || 'classic') === b.id
                                  ? 'bg-[#3C2920] border-[#E0A32E]'
                                  : 'bg-[#1C1411] border-[#3B2B22] hover:border-[#634839]'
                              }`}
                            >
                              <span
                                className="w-6 h-6 rounded-full border border-white/30 shrink-0"
                                style={{ backgroundColor: b.skin }}
                              />
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-[#F8EDDC] truncate">
                                  {b.name}
                                </div>
                                <div className="text-[10px] text-[#B59879] truncate">
                                  {b.sub}
                                </div>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="border-t border-[#3B2B22] pt-3">
                        <h3 className="text-xs font-bold text-[#F8EDDC] mb-2">
                          Textura de Papel ({PAPER_TYPES.length})
                        </h3>
                        <div className="grid grid-cols-2 gap-2">
                          {PAPER_TYPES.map((pm) => (
                            <button
                              key={pm.id}
                              type="button"
                              onClick={() => handleSetPaper(pm.id)}
                              className={`flex items-center gap-2 p-2 rounded-lg border text-left cursor-pointer ${
                                (look.paper || 'crochet') === pm.id
                                  ? 'bg-[#3C2920] border-[#E0A32E]'
                                  : 'bg-[#1C1411] border-[#3B2B22] hover:border-[#634839]'
                              }`}
                            >
                              <span
                                className="w-5 h-5 rounded-md border border-white/30 shrink-0"
                                style={{
                                  background: `linear-gradient(135deg, ${pm.swatch}, ${pm.accent})`,
                                }}
                              />
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-[#F8EDDC] truncate">
                                  {pm.name}
                                </div>
                                <div className="text-[10px] text-[#B59879] truncate">
                                  {pm.sub}
                                </div>
                              </div>
                            </button>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleGenerateSameThemeSeries(sameThemeCount)}
                          className="mt-2.5 w-full py-2 px-3 text-xs font-bold rounded-lg bg-[#C4623C] hover:bg-[#d36d45] text-white cursor-pointer flex items-center justify-center gap-1.5"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          Gerar {sameThemeCount} Bonecas com Esta Textura
                        </button>
                      </div>

                      <div className="border-t border-[#3B2B22] pt-3">
                        <h3 className="text-xs font-bold text-[#F8EDDC] mb-2">
                          Pets de Papel ({PETS.length - 1})
                        </h3>
                        <div className="grid grid-cols-2 gap-2">
                          {PETS.map((pet) => (
                            <button
                              key={pet.id}
                              type="button"
                              onClick={() => handleSetPet(pet.id)}
                              className={`flex items-center gap-2 p-2 rounded-lg border text-left cursor-pointer ${
                                (look.pet || 'none') === pet.id
                                  ? 'bg-[#3C2920] border-[#E0A32E]'
                                  : 'bg-[#1C1411] border-[#3B2B22] hover:border-[#634839]'
                              }`}
                            >
                              <span
                                className="w-4 h-4 rounded-full shrink-0"
                                style={{ backgroundColor: pet.color }}
                              />
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-[#F8EDDC] truncate">
                                  {pet.name}
                                </div>
                                <div className="text-[10px] text-[#B59879] truncate">
                                  {pet.sub}
                                </div>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="border-t border-[#3B2B22] pt-3">
                        <h3 className="text-xs font-bold text-[#F8EDDC] mb-2">
                          Expressões & Poses ({EXPRESSION_POSES.length})
                        </h3>
                        <div className="grid grid-cols-2 gap-1.5">
                          {EXPRESSION_POSES.map((ep) => (
                            <button
                              key={ep.id}
                              type="button"
                              onClick={() => handleSetPose(ep.id)}
                              className={`px-2.5 py-1.5 rounded-lg border text-left cursor-pointer ${
                                (look.pose || 'happy') === ep.id
                                  ? 'bg-[#E0A32E] border-[#E0A32E] text-[#24160E]'
                                  : 'bg-[#1C1411] border-[#3B2B22] text-[#C6A987]'
                              }`}
                            >
                              <div className="text-xs font-bold truncate">{ep.name}</div>
                            </button>
                          ))}
                        </div>
                      </div>
                    </>
                  )}

                  {inspectorTab === 'scene' && (
                    <>
                      {/* Multi-Scene Video Playlist & Same-Theme Series Builder */}
                      <div className="bg-[#1C1411] border border-[#3E2D24] rounded-xl p-3 flex flex-col gap-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <h3 className="text-xs font-bold text-[#F8EDDC]">
                              Roteiro do Vídeo ({videoQueue.length} {videoQueue.length === 1 ? 'cena' : 'cenas'})
                            </h3>
                            <p className="text-[10px] text-[#9E8468]">
                              {useVideoQueue && videoQueue.length > 0
                                ? `Total: ${fmtTime(videoQueue.length * blockDuration)} (${blockDuration}s por cena)`
                                : 'Adicione várias cenas ou gere looks do mesmo tema'}
                            </p>
                          </div>
                          {videoQueue.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setUseVideoQueue((v) => !v)}
                              className={`px-2.5 py-1 text-[11px] font-bold rounded-md cursor-pointer shrink-0 ${
                                useVideoQueue
                                  ? 'bg-[#7C8B4B] text-[#1A1F0A]'
                                  : 'bg-[#251B16] text-[#9E8468] border border-[#3E2D24]'
                              }`}
                            >
                              {useVideoQueue ? 'Roteiro Ativo' : 'Ativar Roteiro'}
                            </button>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleAddSceneToVideo(sceneIdx)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-bold rounded-lg bg-[#E0A32E] hover:bg-[#ebb13e] text-[#24160E] cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            Adicionar Cena Atual
                          </button>
                          {videoQueue.length > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setVideoQueue([]);
                                setUseVideoQueue(false);
                              }}
                              className="px-2.5 py-1.5 text-[11px] font-semibold rounded-lg bg-[#251B16] hover:bg-[#33241D] text-[#C6A987] cursor-pointer"
                            >
                              Limpar Lista
                            </button>
                          )}
                        </div>

                        {/* Same-theme series generator */}
                        <div className="border-t border-[#2E211B] pt-2.5 flex flex-col gap-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold text-[#E8D5BC]">
                              Série no Mesmo Tema & Cenário
                            </span>
                            <button
                              type="button"
                              onClick={() => setSameThemeKeepDoll((v) => !v)}
                              className="px-2 py-0.5 text-[10px] font-semibold rounded bg-[#251B16] border border-[#3E2D24] text-[#C6A987] hover:text-[#F8EDDC] cursor-pointer"
                            >
                              {sameThemeKeepDoll ? 'Mesma boneca' : 'Variar bonecas'}
                            </button>
                          </div>
                          <div className="flex items-center gap-1.5">
                            {[3, 4, 5, 6].map((n) => (
                              <button
                                key={n}
                                type="button"
                                onClick={() => setSameThemeCount(n)}
                                className={`px-2 py-1 text-[11px] font-bold rounded cursor-pointer ${
                                  sameThemeCount === n
                                    ? 'bg-[#C4623C] text-white'
                                    : 'bg-[#251B16] text-[#9E8468]'
                                }`}
                              >
                                {n}×
                              </button>
                            ))}
                            <button
                              type="button"
                              onClick={() => handleGenerateSameThemeSeries(sameThemeCount)}
                              className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-[11px] font-bold rounded-lg bg-[#C4623C] hover:bg-[#d36d45] text-white cursor-pointer"
                            >
                              <Shuffle className="w-3 h-3" />
                              Gerar {sameThemeCount} Looks ({PAPER_TYPES.find((p) => p.id === (look.paper || 'crochet'))?.name})
                            </button>
                          </div>
                        </div>

                        {/* Opening Animation Style */}
                        <div className="flex items-center justify-between gap-2 border-t border-[#2E211B] pt-2">
                          <span className="text-[11px] font-semibold text-[#C6A987]">
                            Abertura:
                          </span>
                          <div className="flex items-center gap-1.5 flex-1 justify-end">
                            <select
                              value={openingStyle}
                              onChange={(e) =>
                                handleSelectOpeningStyle(e.target.value as OpeningStyleId, true)
                              }
                              className="px-2 py-1 text-[11px] font-semibold rounded bg-[#251B16] border border-[#3E2D24] text-[#F8EDDC] max-w-[175px]"
                            >
                              {OPENING_STYLES.map((op) => (
                                <option key={op.id} value={op.id}>
                                  {op.name}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => handleSelectOpeningStyle(openingStyle, true)}
                              className="px-2 py-1 text-[11px] font-bold rounded bg-[#3A2A22] hover:bg-[#4B362C] text-[#E0A32E] cursor-pointer whitespace-nowrap"
                              title="Ver abertura desde o início"
                            >
                              Testar
                            </button>
                          </div>
                        </div>

                        {/* Duration per scene/doll block */}
                        <div className="flex items-center justify-between gap-2 border-t border-[#2E211B] pt-2">
                          <span className="text-[11px] font-semibold text-[#C6A987]">
                            Tempo por cena:
                          </span>
                          <div className="flex items-center gap-1">
                            {([15, 30, 60] as const).map((sec) => (
                              <button
                                key={sec}
                                type="button"
                                onClick={() => setBlockDuration(sec)}
                                className={`px-2 py-1 text-[11px] font-bold rounded cursor-pointer tabular-nums ${
                                  blockDuration === sec
                                    ? 'bg-[#E0A32E] text-[#24160E]'
                                    : 'bg-[#251B16] text-[#9E8468]'
                                }`}
                              >
                                {sec}s
                              </button>
                            ))}
                          </div>
                        </div>

                        {videoQueue.length > 0 && (
                          <div className="flex flex-col gap-1.5 max-h-48 overflow-y-auto pt-1">
                            {videoQueue.map((item, idx) => {
                              const sc = SCENES[item.sceneId];
                              const dollMeta = DOLL_BASES.find((b) => b.id === (item.look.dollBase || 'classic'));
                              const paperMeta = PAPER_TYPES.find((p) => p.id === (item.look.paper || 'crochet'));
                              return (
                                <div
                                  key={item.id}
                                  className={`flex items-center gap-2 p-1.5 rounded-lg border text-left ${
                                    useVideoQueue && timelineInfo.cycle === idx
                                      ? 'bg-[#3C2920] border-[#E0A32E]'
                                      : 'bg-[#251B16] border-[#382921]'
                                  }`}
                                >
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setUseVideoQueue(true);
                                      seekTo(idx * 60 + 0.02);
                                    }}
                                    className="flex-1 min-w-0 text-left cursor-pointer"
                                  >
                                    <div className="text-[11px] font-bold text-[#F8EDDC] truncate">
                                      {idx + 1}. {sc?.short} · {dollMeta?.name}
                                    </div>
                                    <div className="text-[10px] text-[#B59879] truncate">
                                      {paperMeta?.name} · {PIECES[item.look.top]?.name}
                                    </div>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleRandomizeBlockLook(item.id)}
                                    title="Sortear outro look do mesmo tema"
                                    className="p-1 text-[#E0A32E] hover:bg-[#1C1411] rounded cursor-pointer"
                                  >
                                    <Shuffle className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleMoveVideoScene(idx, -1)}
                                    disabled={idx === 0}
                                    className="p-1 text-[#C6A987] hover:text-white disabled:opacity-30 cursor-pointer"
                                  >
                                    <ArrowUp className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleMoveVideoScene(idx, 1)}
                                    disabled={idx === videoQueue.length - 1}
                                    className="p-1 text-[#C6A987] hover:text-white disabled:opacity-30 cursor-pointer"
                                  >
                                    <ArrowDown className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveVideoScene(item.id)}
                                    className="p-1 text-[#9E8468] hover:text-[#EF4444] cursor-pointer"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <h3 className="text-xs font-semibold text-[#C6A987]">
                            Cenários de Recorte ({SCENES.length})
                          </h3>
                        </div>
                        <div className="flex flex-wrap gap-1.5 mb-3">
                          {sceneTags.map((tag) => (
                            <button
                              key={tag}
                              type="button"
                              onClick={() => setSceneTagFilter(tag)}
                              className={`px-2.5 py-1 text-[11px] font-semibold rounded-md cursor-pointer ${
                                sceneTagFilter === tag
                                  ? 'bg-[#E0A32E] text-[#24160E]'
                                  : 'bg-[#1C1411] text-[#C6A987]'
                              }`}
                            >
                              {tag}
                            </button>
                          ))}
                        </div>
                        <div className="grid grid-cols-3 gap-2.5">
                          {filteredScenes.map((sc) => (
                            <div
                              key={sc.id}
                              className={`relative rounded-xl overflow-hidden border transition-all flex flex-col ${
                                sceneIdx === sc.id
                                  ? 'border-[#E0A32E] ring-2 ring-[#E0A32E]/40'
                                  : 'border-[#3E2D24] opacity-90 hover:opacity-100'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => handleSelectScene(sc.id)}
                                className="text-left cursor-pointer"
                              >
                                {sceneThumbs[sc.id] ? (
                                  <img
                                    src={sceneThumbs[sc.id]}
                                    alt={sc.name}
                                    className={`w-full object-cover ${
                                      format === '16:9' ? 'aspect-video' : 'aspect-[9/16]'
                                    }`}
                                    referrerPolicy="no-referrer"
                                  />
                                ) : (
                                  <div
                                    className={`w-full bg-[#1C1411] grid place-items-center text-[10px] text-[#9E8468] ${
                                      format === '16:9' ? 'aspect-video' : 'aspect-[9/16]'
                                    }`}
                                  >
                                    …
                                  </div>
                                )}
                                <div className="bg-[#18110E]/90 px-1.5 py-1 text-[11px] font-semibold text-[#F8EDDC] truncate">
                                  {sc.short}
                                </div>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleAddSceneToVideo(sc.id)}
                                className="w-full py-1 bg-[#2B1F19] hover:bg-[#E0A32E] hover:text-[#24160E] text-[10px] font-bold text-[#E0A32E] border-t border-[#3E2D24] transition-colors cursor-pointer"
                              >
                                + Vídeo
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="border-t border-[#3B2B22] pt-4">
                        <label className="block text-xs font-semibold text-[#C6A987] mb-1.5">
                          Etiqueta do Canal Kids (aparece na moldura)
                        </label>
                        <input
                          type="text"
                          value={channelTitle}
                          onChange={(e) => setChannelTitle(e.target.value)}
                          placeholder="Ex: Ateliê da Lulu ✿"
                          className="w-full px-3 py-2 text-sm font-semibold rounded-lg bg-[#1C1411] border border-[#443127] text-[#F8EDDC] focus:outline-none focus:border-[#E0A32E]"
                        />
                      </div>

                      <div className="flex items-center justify-between gap-3 py-2 border-t border-[#3B2B22]">
                        <div>
                          <div className="text-xs font-semibold text-[#F8EDDC]">
                            Moldura de caderno de crochê
                          </div>
                          <div className="text-[11px] text-[#9E8468]">
                            Borda artesanal com flores nos cantos
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setParams((p) => ({ ...p, frame: !p.frame }))}
                          className={`px-3 py-1.5 text-xs font-bold rounded-lg cursor-pointer ${
                            params.frame
                              ? 'bg-[#7C8B4B] text-[#1A1F0A]'
                              : 'bg-[#1C1411] text-[#9E8468] border border-[#3E2D24]'
                          }`}
                        >
                          {params.frame ? 'Ligada' : 'Oculta'}
                        </button>
                      </div>
                    </>
                  )}

                  {inspectorTab === 'studio' && (
                    <>
                      <div className="border-b border-[#3B2B22] pb-3">
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <h3 className="text-xs font-bold text-[#F8EDDC]">
                            Animação de Abertura ({OPENING_STYLES.length - 1} estilos)
                          </h3>
                          <button
                            type="button"
                            onClick={() => handleSelectOpeningStyle(openingStyle, true)}
                            className="px-2.5 py-1 text-[11px] font-bold rounded bg-[#E0A32E] text-[#24160E] cursor-pointer"
                          >
                            Ver Abertura
                          </button>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          {OPENING_STYLES.map((op) => (
                            <button
                              key={op.id}
                              type="button"
                              onClick={() => handleSelectOpeningStyle(op.id, true)}
                              className={`p-2 rounded-lg border text-left cursor-pointer ${
                                openingStyle === op.id
                                  ? 'bg-[#3C2920] border-[#E0A32E]'
                                  : 'bg-[#1C1411] border-[#3B2B22] hover:border-[#634839]'
                              }`}
                            >
                              <div className="text-xs font-bold text-[#F8EDDC] truncate">
                                {op.name}
                              </div>
                              <div className="text-[10px] text-[#B59879] truncate">
                                {op.sub}
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="flex flex-col gap-3">
                        {(
                          [
                            ['speed', 'Velocidade da animação', 0.4, 2, 0.05, (v: number) => `${v.toFixed(2)}×`],
                            ['zoom', 'Tamanho da boneca', 0.78, 1.2, 0.01, (v: number) => `${Math.round(v * 100)}%`],
                            ['fuzz', 'Fiapos e partículas', 0, 2, 0.05, (v: number) => `${Math.round(v * 100)}%`],
                            ['glow', 'Brilho da luz', 0, 1.6, 0.05, (v: number) => `${Math.round(v * 100)}%`],
                            ['relief', 'Relevo dos pontos', 0.3, 1.5, 0.05, (v: number) => `${Math.round(v * 100)}%`],
                            ['shadow', 'Sombra macia', 0, 1.6, 0.05, (v: number) => `${Math.round(v * 100)}%`],
                            ['grain', 'Grão do tecido', 0, 1.6, 0.05, (v: number) => `${Math.round(v * 100)}%`],
                          ] as Array<
                            [keyof Omit<StudioParams, 'frame'>, string, number, number, number, (v: number) => string]
                          >
                        ).map(([key, label, min, max, step, fmt]) => (
                          <div key={key}>
                            <div className="flex justify-between text-xs font-semibold text-[#C6A987]">
                              <span>{label}</span>
                              <span className="text-[#E0A32E] tabular-nums">{fmt(params[key])}</span>
                            </div>
                            <input
                              type="range"
                              min={min}
                              max={max}
                              step={step}
                              value={params[key]}
                              onChange={(e) =>
                                setParams((prev) => ({
                                  ...prev,
                                  [key]: parseFloat(e.target.value),
                                }))
                              }
                              className="studio-range"
                            />
                          </div>
                        ))}
                      </div>

                      <div className="border-t border-[#3B2B22] pt-3 flex flex-col gap-3">
                        <div className="flex items-center gap-2 text-xs font-semibold text-[#F8EDDC]">
                          <Music className="w-4 h-4 text-[#E0A32E]" />
                          Música & Efeitos
                        </div>
                        <div>
                          <div className="flex justify-between text-xs font-semibold text-[#C6A987]">
                            <span>Volume da música</span>
                            <span className="text-[#E0A32E] tabular-nums">
                              {Math.round(musicVol * 100)}%
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={1}
                            step={0.01}
                            value={musicVol}
                            onChange={(e) => {
                              const v = parseFloat(e.target.value);
                              setMusicVol(v);
                              audioEngine.ensure();
                              audioEngine.setMusicVolume(v);
                            }}
                            className="studio-range"
                          />
                        </div>
                        <div>
                          <div className="flex justify-between text-xs font-semibold text-[#C6A987]">
                            <span>Volume dos efeitos</span>
                            <span className="text-[#E0A32E] tabular-nums">
                              {Math.round(sfxVol * 100)}%
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={1}
                            step={0.01}
                            value={sfxVol}
                            onChange={(e) => {
                              const v = parseFloat(e.target.value);
                              setSfxVol(v);
                              audioEngine.ensure();
                              audioEngine.setSfxVolume(v);
                            }}
                            className="studio-range"
                          />
                        </div>

                        <label className="inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg bg-[#1C1411] hover:bg-[#33241D] border border-[#443127] text-[#E8D5BC] cursor-pointer">
                          <Upload className="w-3.5 h-3.5" />
                          Importar trilha MP3 / WAV
                          <input
                            type="file"
                            accept="audio/mpeg,audio/wav,audio/*"
                            onChange={handleUploadMusic}
                            className="hidden"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            audioEngine.ensure();
                            audioEngine.stopCustomMusic();
                            setMusicDesc(
                              'Trilha padrão: caixinha de música e harpa suave — gerada ao vivo e incluída no vídeo.'
                            );
                            addToast('Caixinha de música restaurada ♪', 'ok');
                          }}
                          className="px-3 py-2 text-xs font-semibold rounded-lg bg-[#1C1411] hover:bg-[#33241D] border border-[#3E2D24] text-[#B59879] cursor-pointer"
                        >
                          Usar caixinha de música do ateliê
                        </button>
                        <p className="text-[11px] text-[#9E8468] leading-relaxed">{musicDesc}</p>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setParams(DEFAULT_PARAMS);
                          addToast('Ajustes padrão restaurados ↺');
                        }}
                        className="py-2 text-xs font-semibold rounded-lg bg-[#1C1411] hover:bg-[#33241D] border border-[#3E2D24] text-[#C6A987] cursor-pointer"
                      >
                        Restaurar ajustes padrão
                      </button>
                    </>
                  )}

                  {inspectorTab === 'export' && (
                    <>
                      <div className="bg-[#1C1411] border border-[#3B2B22] rounded-xl p-3">
                        <div className="text-xs font-semibold text-[#C6A987]">Resolução ativa</div>
                        <div className="font-display text-lg font-bold text-[#F8EDDC] tabular-nums mt-0.5">
                          {stageDims.W} × {stageDims.H} · {format === '16:9' ? 'YouTube Kids' : 'Shorts'}
                        </div>
                        <p className="text-[11px] text-[#9E8468] mt-1">
                          Altere entre 1920×1080 e 1080×1920 na barra superior do palco.
                        </p>
                      </div>

                      {videoQueue.length > 0 && (
                        <div className="bg-[#2B1E18] border border-[#E0A32E]/50 rounded-xl p-3 flex items-center justify-between gap-3">
                          <div>
                            <div className="text-xs font-bold text-[#F8EDDC]">
                              Roteiro com {videoQueue.length} {videoQueue.length === 1 ? 'cena' : 'cenas'}
                            </div>
                            <div className="text-[11px] text-[#C6A987] tabular-nums">
                              Duração total: {fmtTime(videoQueue.length * blockDuration)} ({blockDuration}s/cena)
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setUseVideoQueue((v) => !v)}
                            className={`px-2.5 py-1.5 text-xs font-bold rounded-lg cursor-pointer shrink-0 ${
                              useVideoQueue
                                ? 'bg-[#7C8B4B] text-[#1A1F0A]'
                                : 'bg-[#1C1411] text-[#9E8468] border border-[#3E2D24]'
                            }`}
                          >
                            {useVideoQueue ? 'Ativo' : 'Inativo'}
                          </button>
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-[#C6A987] mb-1">
                            Taxa de quadros
                          </label>
                          <select
                            value={fps}
                            onChange={(e) => setFps(parseInt(e.target.value, 10))}
                            className="w-full px-3 py-2 text-xs font-semibold rounded-lg bg-[#1C1411] border border-[#443127] text-[#F8EDDC]"
                          >
                            <option value={30}>30 fps</option>
                            <option value={60}>60 fps</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[#C6A987] mb-1">
                            {useVideoQueue && videoQueue.length > 0 ? 'Tempo por cena' : 'Duração'}
                          </label>
                          {useVideoQueue && videoQueue.length > 0 ? (
                            <select
                              value={blockDuration}
                              onChange={(e) =>
                                setBlockDuration(parseInt(e.target.value, 10) as 15 | 30 | 60)
                              }
                              className="w-full px-3 py-2 text-xs font-semibold rounded-lg bg-[#1C1411] border border-[#443127] text-[#F8EDDC]"
                            >
                              <option value={15}>15s / cena (Total {fmtTime(videoQueue.length * 15)})</option>
                              <option value={30}>30s / cena (Total {fmtTime(videoQueue.length * 30)})</option>
                              <option value={60}>60s / cena (Total {fmtTime(videoQueue.length * 60)})</option>
                            </select>
                          ) : (
                            <select
                              value={duration}
                              onChange={(e) => {
                                const d = parseInt(e.target.value, 10);
                                setDuration(d);
                                runtimeRef.current.dur = d;
                                seekTo(0);
                              }}
                              className="w-full px-3 py-2 text-xs font-semibold rounded-lg bg-[#1C1411] border border-[#443127] text-[#F8EDDC]"
                            >
                              <option value={15}>15 segundos</option>
                              <option value={30}>30 segundos</option>
                              <option value={60}>60 segundos</option>
                              <option value={180}>3 minutos</option>
                              <option value={300}>5 minutos</option>
                              <option value={600}>10 minutos</option>
                            </select>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-3 py-2 border-t border-b border-[#3B2B22]">
                        <span className="text-xs font-semibold text-[#F8EDDC]">
                          Incluir música e efeitos no vídeo
                        </span>
                        <button
                          type="button"
                          onClick={() => setIncludeMusic((v) => !v)}
                          className={`px-3 py-1.5 text-xs font-bold rounded-lg cursor-pointer ${
                            includeMusic
                              ? 'bg-[#7C8B4B] text-[#1A1F0A]'
                              : 'bg-[#1C1411] text-[#9E8468] border border-[#3E2D24]'
                          }`}
                        >
                          {includeMusic ? 'Sim' : 'Mudo'}
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={handleStartExport}
                        className="w-full py-3 text-sm font-bold rounded-xl bg-[#E0A32E] hover:bg-[#ebb13e] text-[#24160E] inline-flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Film className="w-4 h-4" />
                        Exportar Vídeo ({stageDims.W}×{stageDims.H})
                      </button>

                      <p className="text-[11px] text-[#B59879] leading-relaxed">
                        {exportCapability} Mantenha esta aba visível durante a gravação em tempo real.
                      </p>
                    </>
                  )}
                </div>
              </aside>
            )}
          </div>
        )}
      </main>

      {/* Recording Progress Overlay */}
      {exportProgress.active && (
        <div className="fixed inset-0 z-50 bg-[#140E0C]/85 backdrop-blur-md grid place-items-center p-4">
          <div className="w-full max-w-md bg-[#251B16] border border-[#4B362B] rounded-2xl p-6 text-center shadow-2xl">
            <div className="w-32 h-32 mx-auto mb-4 relative">
              <svg width="128" height="128" className="-rotate-90">
                <circle
                  cx="64"
                  cy="64"
                  r="56"
                  stroke="#3E2D24"
                  strokeWidth="10"
                  fill="none"
                />
                <circle
                  cx="64"
                  cy="64"
                  r="56"
                  stroke="#E0A32E"
                  strokeWidth="10"
                  fill="none"
                  strokeLinecap="round"
                  strokeDasharray="351.8"
                  strokeDashoffset={351.8 * (1 - clamp(exportProgress.progress, 0, 1))}
                />
              </svg>
              <div className="absolute inset-0 grid place-items-center font-display text-2xl font-bold text-[#E0A32E] tabular-nums">
                {Math.round(clamp(exportProgress.progress, 0, 1) * 100)}%
              </div>
            </div>
            <h3 className="font-display text-xl font-bold text-[#F8EDDC] mb-1">
              {exportProgress.title}
            </h3>
            <p className="text-xs text-[#C6A987] mb-3">{exportProgress.subtitle}</p>
            <div className="text-xs font-semibold text-[#E8D5BC] tabular-nums mb-5">
              {exportProgress.meta}
            </div>
            <button
              type="button"
              onClick={() => {
                exporterRef.current.cancel();
                addToast('Gravação cancelada', 'warn');
              }}
              className="w-full py-2.5 text-xs font-semibold rounded-lg bg-[#1C1411] hover:bg-[#33241D] border border-[#443127] text-[#F8EDDC] cursor-pointer"
            >
              Cancelar gravação
            </button>
          </div>
        </div>
      )}

      {/* Export Result Modal */}
      {exportResult && (
        <div className="fixed inset-0 z-50 bg-[#140E0C]/85 backdrop-blur-md grid place-items-center p-4">
          <div className="w-full max-w-xl bg-[#251B16] border border-[#4B362B] rounded-2xl p-6 shadow-2xl">
            <h3 className="font-display text-xl font-bold text-[#F8EDDC] mb-1">
              Vídeo pronto ({exportResult.ext.toUpperCase()})
            </h3>
            <div className="flex items-center gap-2 text-xs text-[#C6A987] mb-4 tabular-nums">
              <span>
                {exportResult.width} × {exportResult.height}
              </span>
              <span aria-hidden="true">·</span>
              <span>{exportResult.fps} fps</span>
              <span aria-hidden="true">·</span>
              <span>{fmtTime(exportResult.duration)}</span>
              <span aria-hidden="true">·</span>
              <span>{exportResult.sizeMB} MB</span>
            </div>

            <video
              src={exportResult.url}
              controls
              playsInline
              className="w-full max-h-[46vh] rounded-xl bg-black mb-4"
            />

            <div className="grid grid-cols-2 gap-3">
              <a
                href={exportResult.url}
                download={exportResult.filename}
                className="inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-bold rounded-xl bg-[#E0A32E] hover:bg-[#ebb13e] text-[#24160E]"
              >
                <Download className="w-4 h-4" />
                Baixar {exportResult.ext.toUpperCase()}
              </a>
              <button
                type="button"
                onClick={() => setExportResult(null)}
                className="py-2.5 px-4 text-sm font-semibold rounded-xl bg-[#1C1411] hover:bg-[#33241D] border border-[#443127] text-[#F8EDDC] cursor-pointer"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Stack */}
      <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold shadow-xl border ${
              t.kind === 'err'
                ? 'bg-[#B91C1C] border-[#EF4444] text-white'
                : t.kind === 'warn'
                ? 'bg-[#B45309] border-[#F59E0B] text-white'
                : 'bg-[#2E211B] border-[#E0A32E] text-[#F8EDDC]'
            }`}
          >
            {t.msg}
          </div>
        ))}
      </div>
    </div>
  );
}
