import type { HatId } from './shop';

export type GameMode = 'story' | 'farm';

export type BiomeId = 'forest' | 'desert' | 'snow' | 'autumn_glade' | 'hell';

export interface StoryBeat {
  id: string;
  chapter: string;
  speaker: string;
  speakerIcon: string;
  text: string;
  tone: 'story' | 'tension' | 'hope' | 'boss' | 'reconcile';
  durationMs?: number;
}

export type GameState =
  | 'menu'
  | 'shop'
  | 'playing'
  | 'trapped'
  | 'paused'
  | 'gameover'
  | 'victory';

export type DefeatReason =
  | 'tarantula'
  | 'mama_spider'
  | 'trunk'
  | 'moving_trunk'
  | 'branch'
  | 'deer'
  | 'web'
  | 'bramble'
  | 'spore'
  | 'hard_obstacle'
  | 'cactus'
  | 'eruptor'
  | 'ice'
  | 'fire'
  | 'bird';

export interface RadarBlip {
  dx: number; // normalized -1..+1 relative to fly heading (right)
  dz: number; // normalized -1..+1 relative to fly heading (forward = -1)
  kind:
    | 'spider'
    | 'web'
    | 'trap'
    | 'deer'
    | 'pollen'
    | 'flask'
    | 'powerup'
    | 'immortality'
    | 'hard_obstacle'
    | 'key'
    | 'medallion'
    | 'cage'
    | 'bird';
}

export interface GameHUDState {
  state: GameState;
  score: number;
  bestScore: number;
  distance: number;
  pollen: number; // unified wallet total
  bankPollen: number; // same unified wallet total
  runCurrency: number; // collected during this run
  currencyIcon: string;
  currencyName: string;
  speedKmh: number;
  altitude: number;
  headingDeg: number;
  dangerLevel: number;
  dangerProgress: number; // 0..1 progress toward next level
  biomeId: BiomeId;
  biomeName: string;
  stumbleActive: boolean;
  stumbleTimer: number; // 0..1 remaining danger ratio
  shieldTimer: number; // seconds remaining
  magnetTimer: number; // seconds remaining
  immortalityTimer: number; // seconds remaining
  speedBoostTimer: number; // seconds remaining
  webTrapped: boolean;
  webEscapeCost: number;
  webTimeLeft: number;
  webTimeMax: number;
  hasKey: boolean;
  medallionsCollected: number;
  keyInserted: boolean;
  medallionsInserted: number;
  cageSpawned: boolean;
  nearCageWall: boolean;
  canInsertAtWall: boolean;
  questObjective: string;
  objectiveAngle: number | null; // radians in fly heading frame (0 = forward/-Z, +PI/2 = right)
  radarBlips: RadarBlip[];
  mode: GameMode;
  storyChapter: number;
  storyChapterTitle: string;
  storyProgress: number;
  onMainTrail: boolean;
  activeHatId: HatId;
  activeHatSkillName: string;
  activeHatSkillBadge: string;
  farmCombo: number;
  radarTrailPoints: Array<{ dx: number; dz: number }>;
  bossActive: boolean;
  bossHp: number;
  bossMaxHp: number;
  bossDefeated: boolean;
  castleCutsceneActive: boolean;
  muted: boolean;
}

export interface GameOverSummary {
  score: number;
  bestScore: number;
  isNewBest: boolean;
  distance: number;
  pollen: number;
  bankPollen: number;
  reason: DefeatReason;
  reasonLabel: string;
}

export interface VictorySummary {
  score: number;
  bestScore: number;
  isNewBest: boolean;
  distance: number;
  runCurrency: number;
  totalCurrency: number;
  rewardBonus: number;
  fliesFreed: number;
}

export interface BiomeDiscoveryInfo {
  biomeId: BiomeId;
  name: string;
  badge: string;
  subtitle: string;
  isNew: boolean;
}

export interface GameCallbacks {
  onHudUpdate: (hud: GameHUDState) => void;
  onStateChange: (state: GameState) => void;
  onGameOver: (summary: GameOverSummary) => void;
  onVictory: (summary: VictorySummary) => void;
  onFloatingText: (text: string, tone: 'gold' | 'green' | 'purple' | 'cyan' | 'warn') => void;
  onBiomeChange: (info: BiomeDiscoveryInfo) => void;
  onStoryBeat: (beat: StoryBeat) => void;
}
