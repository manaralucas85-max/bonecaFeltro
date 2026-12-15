export type FormatMode = '16:9' | '9:16';

export type StudioMode = 'video' | 'thumbnail';

export type PieceCategory = 'hair' | 'top' | 'bottom' | 'shoes' | 'acc';

export type StitchKind = 'sc' | 'dc' | 'chain' | 'lace' | 'weave';

export type PaperTypeId =
  | 'crochet'
  | 'kraft'
  | 'holographic'
  | 'glitter'
  | 'sheet_music'
  | 'origami'
  | 'newspaper'
  | 'watercolor'
  | 'cardboard'
  | 'pastel'
  | 'starry'
  | 'grid_notebook';

export type DollBaseId =
  | 'classic'
  | 'kitty'
  | 'robot'
  | 'capybara'
  | 'vampire'
  | 'mermaid'
  | 'alien'
  | 'fairy'
  | 'bear'
  | 'panda'
  | 'fox'
  | 'devil'
  | 'angel'
  | 'skeleton'
  | 'witch'
  | 'origami_doll';

export type PetId =
  | 'none'
  | 'capybara'
  | 'dragon'
  | 'unicorn'
  | 'kitty'
  | 'dachshund'
  | 'fox'
  | 'axolotl'
  | 'bunny'
  | 'panda'
  | 'owl'
  | 'frog'
  | 'penguin';

export type ExpressionPoseId =
  | 'normal'
  | 'happy'
  | 'surprised'
  | 'wink'
  | 'excited'
  | 'love'
  | 'star_eyes'
  | 'sleepy'
  | 'cheeky'
  | 'shy'
  | 'singing'
  | 'dancing'
  | 'victory'
  | 'waving'
  | 'spinning'
  | 'jumping';

export type GameModeId =
  | 'parade'
  | 'free'
  | 'roulette'
  | 'battle'
  | 'mystery'
  | 'color_challenge'
  | 'blind_box'
  | 'stage_show'
  | 'before_after'
  | 'collection';

export interface SpriteAsset {
  c: HTMLCanvasElement;
  ax: number;
  ay: number;
  w: number;
  h: number;
}

export interface PieceMount {
  key: string;
  part: string;
  layer: number;
  mirror?: boolean;
  order?: number;
}

export interface CrochetPiece {
  id: string;
  cat: PieceCategory;
  name: string;
  sub: string;
  color: string;
  mounts: PieceMount[];
  slot?: string;
  spr: Record<string, SpriteAsset>;
}

export interface DollLook {
  hair: string;
  top: string;
  bottom: string;
  shoes: string;
  acc: string[];
  dollBase?: DollBaseId;
  paper?: PaperTypeId;
  pet?: PetId;
  pose?: ExpressionPoseId;
}

export interface StudioParams {
  speed: number;
  zoom: number;
  fuzz: number;
  glow: number;
  relief: number;
  shadow: number;
  grain: number;
  frame: boolean;
}

export interface Matrix2D {
  x: number;
  y: number;
  rot: number;
  s: number;
}

export interface SceneDefinition {
  id: number;
  name: string;
  short: string;
  tag: string;
}

export type ThumbnailTemplate =
  | 'before_after'
  | 'mystery_reveal'
  | 'vs_battle'
  | 'challenge_pop'
  | 'princess_glow';

export type ThumbnailFormat = '1280x720' | '1920x1080' | '1080x1920';

export type ThumbnailTheme =
  | 'sunny_coral'
  | 'candy_sky'
  | 'atelier_gold'
  | 'berry_magic'
  | 'mint_party';

export type DollExpression = ExpressionPoseId;

export interface ThumbnailConfig {
  template: ThumbnailTemplate;
  format: ThumbnailFormat;
  theme: ThumbnailTheme;
  headline: string;
  subHeadline: string;
  badgeText: string;
  reactionEmoji: string;
  showArrow: boolean;
  showSparkles: boolean;
  showBadges: boolean;
  stickerOutline: number;
  dollScale: number;
  expression: DollExpression;
  altLook: DollLook;
}

export interface ExportProgress {
  active: boolean;
  progress: number;
  title: string;
  subtitle: string;
  meta: string;
}

export interface ExportResult {
  url: string;
  filename: string;
  ext: 'mp4' | 'webm';
  sizeMB: string;
  width: number;
  height: number;
  fps: number;
  duration: number;
  hasAudio: boolean;
}

export type OpeningStyleId =
  | 'scissors_unfold'
  | 'craft_envelope'
  | 'gift_ribbon'
  | 'origami_bloom'
  | 'notebook_flip'
  | 'curtain_cut'
  | 'auto';

export interface VideoSceneBlock {
  id: string;
  sceneId: number;
  look: DollLook;
  openingStyle?: OpeningStyleId;
}

