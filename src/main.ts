import './style.css';
import { PLAYER } from './game/constants';
import { GameEngine } from './game/engine';
import { SwipeTrail } from './game/input';
import {
  CHASER_SPECIES_CATALOG,
  HAT_CATALOG,
  PLAYER_SPECIES_CATALOG,
  type ChaserSpeciesId,
  type HatId,
  type PlayerSpeciesId,
  type ShopItem,
  type ShopState,
} from './game/shop';
import {
  type BiomeDiscoveryInfo,
  type BiomeId,
  GameCallbacks,
  GameHUDState,
  type GameMode,
  GameOverSummary,
  GameState,
  RadarBlip,
  type StoryBeat,
  VictorySummary,
} from './game/types';

const GAMEOVER_GUARD_MS = 350;
const FLOAT_LIFETIME_MS = 1200;
const BIOME_BANNER_MS = 3350;
const DEV_CODE = 'kidnkod';
const DEV_BUFFER_MAX = 16;
const BIOME_BANNER_CLASSES = [
  'biome-banner-forest',
  'biome-banner-desert',
  'biome-banner-snow',
  'biome-banner-autumn_glade',
  'biome-banner-hell',
] as const;
const STORY_TONE_CLASSES = [
  'story-tone-story',
  'story-tone-tension',
  'story-tone-hope',
  'story-tone-boss',
  'story-tone-reconcile',
] as const;
const STORY_BEAT_DEFAULT_MS = 5600;

type FloatingTone = 'gold' | 'green' | 'purple' | 'cyan' | 'warn';
type ShopTab = 'player' | 'chaser' | 'hats';
type HatTarget = 'player' | 'chaser';
type DevPowerup = 'immortality' | 'magnet' | 'speed';

interface UiElements {
  gameContainer: HTMLElement;
  hud: HTMLElement;
  hudScore: HTMLElement;
  hudBest: HTMLElement;
  hudDistance: HTMLElement;
  hudSpeed: HTMLElement;
  hudAltitude: HTMLElement;
  hudLevel: HTMLElement;
  hudLevelBar: HTMLElement;
  hudBiome: HTMLElement;
  hudHatSkill: HTMLElement;
  hudCurrencyIcon: HTMLElement;
  hudCurrencyName: HTMLElement;
  hudPollen: HTMLElement;
  questPanel: HTMLElement;
  questKey: HTMLElement;
  questMed0: HTMLElement;
  questMed1: HTMLElement;
  questMed2: HTMLElement;
  questObjective: HTMLElement;
  storyChapterLabel: HTMLElement;
  storyProgressBar: HTMLElement;
  storyTrailBadge: HTMLElement;
  farmPanel: HTMLElement;
  farmRunCurrency: HTMLElement;
  farmCombo: HTMLElement;
  cageInsertBanner: HTMLElement;
  bossBanner: HTMLElement;
  bossHpText: HTMLElement;
  bossHpBar: HTMLElement;
  bossHpHint: HTMLElement;
  castleCutsceneOverlay: HTMLElement;
  btnInsertCage: HTMLButtonElement;
  btnMute: HTMLButtonElement;
  btnMuteLabel: HTMLElement;
  btnPause: HTMLButtonElement;
  powerupImmortality: HTMLElement;
  powerupImmortalityTime: HTMLElement;
  powerupImmortalityBar: HTMLElement;
  powerupMagnet: HTMLElement;
  powerupMagnetTime: HTMLElement;
  powerupMagnetBar: HTMLElement;
  powerupShield: HTMLElement;
  powerupShieldTime: HTMLElement;
  powerupShieldBar: HTMLElement;
  powerupSpeed: HTMLElement;
  powerupSpeedTime: HTMLElement;
  powerupSpeedBar: HTMLElement;
  dangerAlert: HTMLElement;
  dangerBar: HTMLElement;
  minimap: HTMLCanvasElement;
  floatLayer: HTMLElement;
  overlayMenu: HTMLElement;
  btnModeStory: HTMLButtonElement;
  btnModeFarm: HTMLButtonElement;
  overlayWeb: HTMLElement;
  webTimerBar: HTMLElement;
  webTimerText: HTMLElement;
  webCost: HTMLElement;
  webPollenHave: HTMLElement;
  btnPayWeb: HTMLButtonElement;
  btnGiveUpWeb: HTMLButtonElement;
  webHint: HTMLElement;
  overlayPause: HTMLElement;
  overlayGameOver: HTMLElement;
  overlayVictory: HTMLElement;
  overlayShop: HTMLElement;
  btnPlay: HTMLButtonElement;
  btnShopMenu: HTMLButtonElement;
  btnShopGameOver: HTMLButtonElement;
  btnShopClose: HTMLButtonElement;
  btnShopPlay: HTMLButtonElement;
  btnResume: HTMLButtonElement;
  btnShopPause: HTMLButtonElement;
  btnRestartPause: HTMLButtonElement;
  btnMutePause: HTMLButtonElement;
  gameoverReason: HTMLElement;
  gameoverRecord: HTMLElement;
  gameoverScore: HTMLElement;
  gameoverBest: HTMLElement;
  gameoverDistance: HTMLElement;
  gameoverPollen: HTMLElement;
  btnReplay: HTMLButtonElement;
  victoryBonus: HTMLElement;
  victoryRecord: HTMLElement;
  victoryScore: HTMLElement;
  victoryBest: HTMLElement;
  victoryDistance: HTMLElement;
  victoryFlies: HTMLElement;
  victoryTotal: HTMLElement;
  btnVictoryEndless: HTMLButtonElement;
  btnVictoryShop: HTMLButtonElement;
  btnVictoryReplay: HTMLButtonElement;
  menuBankPollen: HTMLElement;
  gameoverBankPollen: HTMLElement;
  shopBankPollen: HTMLElement;
  tabPlayer: HTMLButtonElement;
  tabChaser: HTMLButtonElement;
  tabHats: HTMLButtonElement;
  shopHatTarget: HTMLElement;
  hatTargetPlayer: HTMLButtonElement;
  hatTargetChaser: HTMLButtonElement;
  shopFeedback: HTMLElement;
  shopGrid: HTMLElement;
  swipeTrail: SVGSVGElement;
  swipeLine: SVGLineElement;
  swipeOrigin: SVGCircleElement;
  swipeTip: SVGCircleElement;
  biomeBanner: HTMLElement;
  biomeBannerTag: HTMLElement;
  biomeBannerTitle: HTMLElement;
  biomeBannerSub: HTMLElement;
  storyBanner: HTMLElement;
  storySpeakerIcon: HTMLElement;
  storySpeaker: HTMLElement;
  storyChapter: HTMLElement;
  storyText: HTMLElement;
  btnDevMenu: HTMLButtonElement;
  btnDevPause: HTMLButtonElement;
  btnDevToggle: HTMLButtonElement;
  overlayDevCode: HTMLElement;
  devCodeInput: HTMLInputElement;
  btnDevCodeSubmit: HTMLButtonElement;
  btnDevCodeCancel: HTMLButtonElement;
  devCodeError: HTMLElement;
  devPanel: HTMLElement;
  btnDevClose: HTMLButtonElement;
}

function mustGet<T extends Element>(id: string): T {
  const el = document.getElementById(id);
  if (!el) {
    throw new Error(`Élément d'interface introuvable : #${id}`);
  }
  return el as unknown as T;
}

function collectUi(): UiElements {
  return {
    gameContainer: mustGet<HTMLElement>('game-container'),
    hud: mustGet<HTMLElement>('hud'),
    hudScore: mustGet<HTMLElement>('hud-score'),
    hudBest: mustGet<HTMLElement>('hud-best'),
    hudDistance: mustGet<HTMLElement>('hud-distance'),
    hudSpeed: mustGet<HTMLElement>('hud-speed'),
    hudAltitude: mustGet<HTMLElement>('hud-altitude'),
    hudLevel: mustGet<HTMLElement>('hud-level'),
    hudLevelBar: mustGet<HTMLElement>('hud-level-bar'),
    hudBiome: mustGet<HTMLElement>('hud-biome'),
    hudHatSkill: mustGet<HTMLElement>('hud-hat-skill'),
    hudCurrencyIcon: mustGet<HTMLElement>('hud-currency-icon'),
    hudCurrencyName: mustGet<HTMLElement>('hud-currency-name'),
    hudPollen: mustGet<HTMLElement>('hud-pollen'),
    questPanel: mustGet<HTMLElement>('quest-panel'),
    questKey: mustGet<HTMLElement>('quest-key'),
    questMed0: mustGet<HTMLElement>('quest-med-0'),
    questMed1: mustGet<HTMLElement>('quest-med-1'),
    questMed2: mustGet<HTMLElement>('quest-med-2'),
    questObjective: mustGet<HTMLElement>('quest-objective'),
    storyChapterLabel: mustGet<HTMLElement>('story-chapter-label'),
    storyProgressBar: mustGet<HTMLElement>('story-progress-bar'),
    storyTrailBadge: mustGet<HTMLElement>('story-trail-badge'),
    farmPanel: mustGet<HTMLElement>('farm-panel'),
    farmRunCurrency: mustGet<HTMLElement>('farm-run-currency'),
    farmCombo: mustGet<HTMLElement>('farm-combo'),
    cageInsertBanner: mustGet<HTMLElement>('cage-insert-banner'),
    bossBanner: mustGet<HTMLElement>('boss-banner'),
    bossHpText: mustGet<HTMLElement>('boss-hp-text'),
    bossHpBar: mustGet<HTMLElement>('boss-hp-bar'),
    bossHpHint: mustGet<HTMLElement>('boss-hp-hint'),
    castleCutsceneOverlay: mustGet<HTMLElement>('castle-cutscene-overlay'),
    btnInsertCage: mustGet<HTMLButtonElement>('btn-insert-cage'),
    btnMute: mustGet<HTMLButtonElement>('btn-mute'),
    btnMuteLabel: mustGet<HTMLElement>('btn-mute-label'),
    btnPause: mustGet<HTMLButtonElement>('btn-pause'),
    powerupImmortality: mustGet<HTMLElement>('powerup-immortality'),
    powerupImmortalityTime: mustGet<HTMLElement>('powerup-immortality-time'),
    powerupImmortalityBar: mustGet<HTMLElement>('powerup-immortality-bar'),
    powerupMagnet: mustGet<HTMLElement>('powerup-magnet'),
    powerupMagnetTime: mustGet<HTMLElement>('powerup-magnet-time'),
    powerupMagnetBar: mustGet<HTMLElement>('powerup-magnet-bar'),
    powerupShield: mustGet<HTMLElement>('powerup-shield'),
    powerupShieldTime: mustGet<HTMLElement>('powerup-shield-time'),
    powerupShieldBar: mustGet<HTMLElement>('powerup-shield-bar'),
    powerupSpeed: mustGet<HTMLElement>('powerup-speed'),
    powerupSpeedTime: mustGet<HTMLElement>('powerup-speed-time'),
    powerupSpeedBar: mustGet<HTMLElement>('powerup-speed-bar'),
    dangerAlert: mustGet<HTMLElement>('danger-alert'),
    dangerBar: mustGet<HTMLElement>('danger-bar'),
    minimap: mustGet<HTMLCanvasElement>('minimap'),
    floatLayer: mustGet<HTMLElement>('float-layer'),
    overlayMenu: mustGet<HTMLElement>('overlay-menu'),
    btnModeStory: mustGet<HTMLButtonElement>('btn-mode-story'),
    btnModeFarm: mustGet<HTMLButtonElement>('btn-mode-farm'),
    overlayWeb: mustGet<HTMLElement>('overlay-web'),
    webTimerBar: mustGet<HTMLElement>('web-timer-bar'),
    webTimerText: mustGet<HTMLElement>('web-timer-text'),
    webCost: mustGet<HTMLElement>('web-cost'),
    webPollenHave: mustGet<HTMLElement>('web-pollen-have'),
    btnPayWeb: mustGet<HTMLButtonElement>('btn-pay-web'),
    btnGiveUpWeb: mustGet<HTMLButtonElement>('btn-giveup-web'),
    webHint: mustGet<HTMLElement>('web-hint'),
    overlayPause: mustGet<HTMLElement>('overlay-pause'),
    overlayGameOver: mustGet<HTMLElement>('overlay-gameover'),
    overlayVictory: mustGet<HTMLElement>('overlay-victory'),
    overlayShop: mustGet<HTMLElement>('overlay-shop'),
    btnPlay: mustGet<HTMLButtonElement>('btn-play'),
    btnShopMenu: mustGet<HTMLButtonElement>('btn-shop-menu'),
    btnShopGameOver: mustGet<HTMLButtonElement>('btn-shop-gameover'),
    btnShopClose: mustGet<HTMLButtonElement>('btn-shop-close'),
    btnShopPlay: mustGet<HTMLButtonElement>('btn-shop-play'),
    btnResume: mustGet<HTMLButtonElement>('btn-resume'),
    btnShopPause: mustGet<HTMLButtonElement>('btn-shop-pause'),
    btnRestartPause: mustGet<HTMLButtonElement>('btn-restart-pause'),
    btnMutePause: mustGet<HTMLButtonElement>('btn-mute-pause'),
    gameoverReason: mustGet<HTMLElement>('gameover-reason'),
    gameoverRecord: mustGet<HTMLElement>('gameover-record'),
    gameoverScore: mustGet<HTMLElement>('gameover-score'),
    gameoverBest: mustGet<HTMLElement>('gameover-best'),
    gameoverDistance: mustGet<HTMLElement>('gameover-distance'),
    gameoverPollen: mustGet<HTMLElement>('gameover-pollen'),
    btnReplay: mustGet<HTMLButtonElement>('btn-replay'),
    victoryBonus: mustGet<HTMLElement>('victory-bonus'),
    victoryRecord: mustGet<HTMLElement>('victory-record'),
    victoryScore: mustGet<HTMLElement>('victory-score'),
    victoryBest: mustGet<HTMLElement>('victory-best'),
    victoryDistance: mustGet<HTMLElement>('victory-distance'),
    victoryFlies: mustGet<HTMLElement>('victory-flies'),
    victoryTotal: mustGet<HTMLElement>('victory-total'),
    btnVictoryEndless: mustGet<HTMLButtonElement>('btn-victory-endless'),
    btnVictoryShop: mustGet<HTMLButtonElement>('btn-victory-shop'),
    btnVictoryReplay: mustGet<HTMLButtonElement>('btn-victory-replay'),
    menuBankPollen: mustGet<HTMLElement>('menu-bank-pollen'),
    gameoverBankPollen: mustGet<HTMLElement>('gameover-bank-pollen'),
    shopBankPollen: mustGet<HTMLElement>('shop-bank-pollen'),
    tabPlayer: mustGet<HTMLButtonElement>('tab-player'),
    tabChaser: mustGet<HTMLButtonElement>('tab-chaser'),
    tabHats: mustGet<HTMLButtonElement>('tab-hats'),
    shopHatTarget: mustGet<HTMLElement>('shop-hat-target'),
    hatTargetPlayer: mustGet<HTMLButtonElement>('hat-target-player'),
    hatTargetChaser: mustGet<HTMLButtonElement>('hat-target-chaser'),
    shopFeedback: mustGet<HTMLElement>('shop-feedback'),
    shopGrid: mustGet<HTMLElement>('shop-grid'),
    swipeTrail: mustGet<SVGSVGElement>('swipe-trail'),
    swipeLine: mustGet<SVGLineElement>('swipe-line'),
    swipeOrigin: mustGet<SVGCircleElement>('swipe-origin'),
    swipeTip: mustGet<SVGCircleElement>('swipe-tip'),
    biomeBanner: mustGet<HTMLElement>('biome-banner'),
    biomeBannerTag: mustGet<HTMLElement>('biome-banner-tag'),
    biomeBannerTitle: mustGet<HTMLElement>('biome-banner-title'),
    biomeBannerSub: mustGet<HTMLElement>('biome-banner-sub'),
    storyBanner: mustGet<HTMLElement>('story-banner'),
    storySpeakerIcon: mustGet<HTMLElement>('story-speaker-icon'),
    storySpeaker: mustGet<HTMLElement>('story-speaker'),
    storyChapter: mustGet<HTMLElement>('story-chapter'),
    storyText: mustGet<HTMLElement>('story-text'),
    btnDevMenu: mustGet<HTMLButtonElement>('btn-dev-menu'),
    btnDevPause: mustGet<HTMLButtonElement>('btn-dev-pause'),
    btnDevToggle: mustGet<HTMLButtonElement>('btn-dev-toggle'),
    overlayDevCode: mustGet<HTMLElement>('overlay-dev-code'),
    devCodeInput: mustGet<HTMLInputElement>('dev-code-input'),
    btnDevCodeSubmit: mustGet<HTMLButtonElement>('btn-dev-code-submit'),
    btnDevCodeCancel: mustGet<HTMLButtonElement>('btn-dev-code-cancel'),
    devCodeError: mustGet<HTMLElement>('dev-code-error'),
    devPanel: mustGet<HTMLElement>('dev-panel'),
    btnDevClose: mustGet<HTMLButtonElement>('btn-dev-close'),
  };
}

function formatInt(value: number): string {
  return Math.round(value).toLocaleString('fr-FR');
}

function formatDistance(value: number): string {
  return Math.floor(Math.max(0, value)).toLocaleString('fr-FR');
}

function formatSeconds(value: number): string {
  return `${Math.max(0, value).toFixed(1)} s`;
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function setHidden(el: HTMLElement, hidden: boolean): void {
  el.classList.toggle('is-hidden', hidden);
}

function isHatId(id: string): id is HatId {
  return HAT_CATALOG.some((item) => item.id === id);
}

function isPlayerSpeciesId(id: string): id is PlayerSpeciesId {
  return PLAYER_SPECIES_CATALOG.some((item) => item.id === id);
}

function isChaserSpeciesId(id: string): id is ChaserSpeciesId {
  return CHASER_SPECIES_CATALOG.some((item) => item.id === id);
}

function isBiomeId(id: string): id is BiomeId {
  return (
    id === 'forest' ||
    id === 'desert' ||
    id === 'snow' ||
    id === 'autumn_glade' ||
    id === 'hell'
  );
}

function isDevPowerup(id: string): id is DevPowerup {
  return id === 'immortality' || id === 'magnet' || id === 'speed';
}

function isTypingTarget(target: EventTarget | null): boolean {
  return target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement;
}

function setQuestSlot(el: HTMLElement, found: boolean, inserted: boolean): void {
  el.classList.toggle('is-inserted', inserted);
  el.classList.toggle('is-found', found && !inserted);
}

function drawMinimap(
  canvas: HTMLCanvasElement,
  blips: RadarBlip[],
  objectiveAngle: number | null,
  trailPoints: Array<{ dx: number; dz: number }>
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  const cx = w / 2;
  const cy = h / 2;
  const r = Math.min(cx, cy) - 4;
  const now = performance.now();
  const trailScale = r - 8;

  ctx.clearRect(0, 0, w, h);

  // Bright emerald radar background
  const bg = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
  bg.addColorStop(0, 'rgba(34, 92, 68, 0.85)');
  bg.addColorStop(1, 'rgba(12, 38, 34, 0.92)');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  // Concentric range rings & crosshair
  ctx.strokeStyle = 'rgba(134, 248, 186, 0.24)';
  ctx.lineWidth = 1;
  for (const frac of [0.38, 0.72]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r * frac, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx, cy + r);
  ctx.moveTo(cx - r, cy);
  ctx.lineTo(cx + r, cy);
  ctx.stroke();

  if (trailPoints.length >= 2) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r - 2, 0, Math.PI * 2);
    ctx.clip();
    ctx.strokeStyle = 'rgba(255, 216, 107, 0.72)';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowColor = 'rgba(255, 216, 107, 0.85)';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    const first = trailPoints[0];
    if (first) {
      ctx.moveTo(cx + first.dx * trailScale, cy + first.dz * trailScale);
      if (trailPoints.length === 2) {
        const last = trailPoints[1];
        if (last) {
          ctx.lineTo(cx + last.dx * trailScale, cy + last.dz * trailScale);
        }
      } else {
        for (let i = 1; i < trailPoints.length - 1; i += 1) {
          const curr = trailPoints[i];
          const next = trailPoints[i + 1];
          if (!curr || !next) continue;
          const mx = cx + ((curr.dx + next.dx) / 2) * trailScale;
          const my = cy + ((curr.dz + next.dz) / 2) * trailScale;
          ctx.quadraticCurveTo(cx + curr.dx * trailScale, cy + curr.dz * trailScale, mx, my);
        }
        const prev = trailPoints[trailPoints.length - 2];
        const last = trailPoints[trailPoints.length - 1];
        if (prev && last) {
          ctx.quadraticCurveTo(
            cx + prev.dx * trailScale,
            cy + prev.dz * trailScale,
            cx + last.dx * trailScale,
            cy + last.dz * trailScale
          );
        }
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  // Blips rotated into fly heading space
  for (const b of blips) {
    const px = cx + b.dx * (r - 8);
    const py = cy + b.dz * (r - 8);

    if (b.kind === 'spider') {
      ctx.fillStyle = '#ff5ea8';
      ctx.beginPath();
      ctx.arc(px, py, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else if (b.kind === 'web') {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px - 3.5, py - 3.5);
      ctx.lineTo(px + 3.5, py + 3.5);
      ctx.moveTo(px + 3.5, py - 3.5);
      ctx.lineTo(px - 3.5, py + 3.5);
      ctx.stroke();
    } else if (b.kind === 'trap') {
      ctx.fillStyle = '#d966ff';
      ctx.beginPath();
      ctx.arc(px, py, 3.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (b.kind === 'deer') {
      ctx.fillStyle = '#d9a473';
      ctx.beginPath();
      ctx.arc(px, py, 3.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (b.kind === 'flask') {
      ctx.fillStyle = '#3ef7ff';
      ctx.beginPath();
      ctx.arc(px, py, 4.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (b.kind === 'powerup') {
      ctx.fillStyle = '#68f5a8';
      ctx.beginPath();
      ctx.arc(px, py, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (b.kind === 'immortality') {
      ctx.save();
      ctx.fillStyle = '#ffe070';
      ctx.shadowColor = '#ffffff';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(px, py, 4.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    } else if (b.kind === 'hard_obstacle') {
      ctx.fillStyle = '#ff5a2a';
      ctx.beginPath();
      ctx.moveTo(px, py - 4.8);
      ctx.lineTo(px + 4.8, py);
      ctx.lineTo(px, py + 4.8);
      ctx.lineTo(px - 4.8, py);
      ctx.closePath();
      ctx.fill();
    } else if (b.kind === 'key') {
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(Math.PI / 4);
      ctx.shadowColor = '#ffe070';
      ctx.shadowBlur = 12;
      ctx.fillStyle = '#ffe070';
      ctx.fillRect(-4.2, -4.2, 8.4, 8.4);
      ctx.strokeStyle = '#fff6c8';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(-4.2, -4.2, 8.4, 8.4);
      ctx.restore();
    } else if (b.kind === 'medallion') {
      ctx.save();
      ctx.shadowColor = '#7dffd4';
      ctx.shadowBlur = 12;
      const med = ctx.createRadialGradient(px - 1.2, py - 1.2, 0.6, px, py, 5.2);
      med.addColorStop(0, '#fff4c4');
      med.addColorStop(0.45, '#7dffd4');
      med.addColorStop(1, '#e2ad28');
      ctx.fillStyle = med;
      ctx.beginPath();
      ctx.arc(px, py, 4.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffe070';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();
    } else if (b.kind === 'cage') {
      const pulse = 0.72 + 0.28 * Math.sin(now / 180);
      ctx.save();
      ctx.shadowColor = '#ff6b4a';
      ctx.shadowBlur = 10 + pulse * 8;
      ctx.fillStyle = `rgba(196, 42, 48, ${0.72 + pulse * 0.22})`;
      ctx.strokeStyle = `rgba(255, 216, 107, ${0.7 + pulse * 0.3})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.rect(px - 5.2, py - 5.2, 10.4, 10.4);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (b.kind === 'bird') {
      ctx.save();
      ctx.shadowColor = '#ff4f38';
      ctx.shadowBlur = 7;
      ctx.strokeStyle = '#ff4f38';
      ctx.fillStyle = '#ff4f38';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(px - 6.4, py + 2.6);
      ctx.lineTo(px - 2.2, py - 1.4);
      ctx.lineTo(px, py + 1.2);
      ctx.lineTo(px + 2.2, py - 1.4);
      ctx.lineTo(px + 6.4, py + 2.6);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(px, py - 3.4);
      ctx.lineTo(px + 1.6, py + 0.4);
      ctx.lineTo(px, py + 3.2);
      ctx.lineTo(px - 1.6, py + 0.4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else {
      ctx.fillStyle = 'rgba(255, 224, 112, 0.85)';
      ctx.beginPath();
      ctx.arc(px, py, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (objectiveAngle !== null) {
    const rim = r - 7;
    const ax = cx + Math.sin(objectiveAngle) * rim;
    const ay = cy - Math.cos(objectiveAngle) * rim;
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(objectiveAngle);
    ctx.shadowColor = '#ffe070';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#ffe070';
    ctx.beginPath();
    ctx.moveTo(0, -7.2);
    ctx.lineTo(5.4, 4.6);
    ctx.lineTo(0, 1.8);
    ctx.lineTo(-5.4, 4.6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#fff6c8';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  }

  // Player arrow pointing forward (up)
  ctx.fillStyle = '#ffe070';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 7);
  ctx.lineTo(cx - 5, cy + 5);
  ctx.lineTo(cx + 5, cy + 5);
  ctx.closePath();
  ctx.fill();
}

function boot(): void {
  const ui = collectUi();
  let currentState: GameState = 'menu';
  let muted = false;
  let gameOverAt = 0;
  let swipeClearTimer = 0;
  let floatSerial = 0;
  let suppressMenuFlash = false;
  let activeTab: ShopTab = 'player';
  let hatTarget: HatTarget = 'player';
  let refreshShopUi: (() => void) | null = null;
  let biomeBannerTimer = 0;
  let storyBeatTimer = 0;
  let selectedMode: GameMode = 'story';
  let devUnlocked = false;
  let devKeyBuffer = '';

  const syncMuteUi = (): void => {
    ui.btnMuteLabel.textContent = muted ? 'Muet' : 'Son';
    ui.btnMutePause.textContent = muted ? 'SON OFF' : 'SON ON';
    ui.btnMute.setAttribute('aria-pressed', muted ? 'true' : 'false');
  };

  const updateBankPills = (bankPollen: number): void => {
    const label = formatInt(Math.max(0, Math.floor(bankPollen)));
    ui.menuBankPollen.textContent = label;
    ui.gameoverBankPollen.textContent = label;
    ui.shopBankPollen.textContent = label;
  };

  const setTabActive = (tab: ShopTab): void => {
    activeTab = tab;
    const tabs: Array<[ShopTab, HTMLButtonElement]> = [
      ['player', ui.tabPlayer],
      ['chaser', ui.tabChaser],
      ['hats', ui.tabHats],
    ];
    for (const [id, button] of tabs) {
      const selected = id === tab;
      button.classList.toggle('is-active', selected);
      button.setAttribute('aria-selected', selected ? 'true' : 'false');
    }
    setHidden(ui.shopHatTarget, tab !== 'hats');
  };

  const setHatTarget = (target: HatTarget): void => {
    hatTarget = target;
    ui.hatTargetPlayer.classList.toggle('is-active', target === 'player');
    ui.hatTargetChaser.classList.toggle('is-active', target === 'chaser');
  };

  const appendShopItem = <T extends string>(
    item: ShopItem<T>,
    owned: boolean,
    equipped: boolean,
    featured: boolean
  ): void => {
    const card = document.createElement('article');
    card.className = 'shop-item';
    card.dataset.id = item.id;
    card.setAttribute('role', 'listitem');
    card.style.setProperty('--item-accent', item.accent);
    if (owned) card.classList.add('is-owned');
    if (equipped) card.classList.add('is-equipped');
    if (featured) card.classList.add('is-featured');

    if (featured) {
      const badge = document.createElement('span');
      badge.className = 'shop-item-badge';
      badge.textContent = 'Vedette';
      card.appendChild(badge);
    }

    const icon = document.createElement('span');
    icon.className = 'shop-item-icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = item.icon;
    card.appendChild(icon);

    const name = document.createElement('h3');
    name.className = 'shop-item-name';
    name.textContent = item.name;
    card.appendChild(name);

    const desc = document.createElement('p');
    desc.className = 'shop-item-desc';
    desc.textContent = item.description;
    card.appendChild(desc);

    const skillBadge = item.skillBadge?.trim() ?? '';
    const skillDescription = item.skillDescription?.trim() ?? '';
    if (skillBadge.length > 0 || skillDescription.length > 0) {
      const skill = document.createElement('div');
      skill.className = 'shop-item-skill';
      if (skillBadge.length > 0) {
        const badge = document.createElement('span');
        badge.className = 'shop-item-skill-badge';
        badge.textContent = skillBadge;
        skill.appendChild(badge);
      }
      if (skillDescription.length > 0) {
        const skillDesc = document.createElement('p');
        skillDesc.className = 'shop-item-skill-desc';
        skillDesc.textContent = skillDescription;
        skill.appendChild(skillDesc);
      }
      card.appendChild(skill);
    }

    const price = document.createElement('p');
    price.className = 'shop-item-price';
    if (owned) {
      price.textContent = equipped ? 'Équipé' : 'Possédé';
    } else if (item.price <= 0) {
      price.textContent = 'Gratuit';
    } else {
      price.textContent = `${formatInt(item.price)} Trésors`;
    }
    card.appendChild(price);

    const action = document.createElement('button');
    action.className = 'shop-item-btn';
    action.type = 'button';
    action.textContent = equipped ? 'Équipé' : owned ? 'Équiper' : 'Acheter';
    card.appendChild(action);

    ui.shopGrid.appendChild(card);
  };

  const renderShop = (shop: ShopState): void => {
    updateBankPills(shop.bankPollen);
    setTabActive(activeTab);
    setHatTarget(hatTarget);
    ui.shopGrid.replaceChildren();

    if (activeTab === 'player') {
      for (const item of PLAYER_SPECIES_CATALOG) {
        appendShopItem(
          item,
          shop.unlockedPlayerSpecies.includes(item.id),
          shop.equippedPlayerSpecies === item.id,
          item.id === 'bee'
        );
      }
      return;
    }

    if (activeTab === 'chaser') {
      for (const item of CHASER_SPECIES_CATALOG) {
        appendShopItem(
          item,
          shop.unlockedChaserSpecies.includes(item.id),
          shop.equippedChaserSpecies === item.id,
          false
        );
      }
      return;
    }

    const equippedHat = hatTarget === 'player' ? shop.equippedPlayerHat : shop.equippedChaserHat;
    for (const item of HAT_CATALOG) {
      appendShopItem(
        item,
        shop.unlockedHats.includes(item.id),
        equippedHat === item.id,
        false
      );
    }
  };

  const applyState = (state: GameState): void => {
    if (suppressMenuFlash && state === 'menu') return;
    currentState = state;
    const hudVisible = state === 'playing' || state === 'paused' || state === 'trapped';
    setHidden(ui.hud, !hudVisible);
    setHidden(ui.overlayMenu, state !== 'menu');
    setHidden(ui.overlayWeb, state !== 'trapped');
    setHidden(ui.overlayPause, state !== 'paused');
    setHidden(ui.overlayGameOver, state !== 'gameover');
    setHidden(ui.overlayVictory, state !== 'victory');
    setHidden(ui.overlayShop, state !== 'shop');
    if (state === 'shop') refreshShopUi?.();
    if (state === 'menu' || state === 'shop' || state === 'gameover') {
      hideStoryBeat();
    }
  };

  const updatePowerup = (
    root: HTMLElement,
    timeEl: HTMLElement,
    barEl: HTMLElement,
    remaining: number,
    duration: number
  ): void => {
    const active = remaining > 0.05;
    setHidden(root, !active);
    if (!active) return;
    timeEl.textContent = formatSeconds(remaining);
    const ratio = duration > 0 ? clamp01(remaining / duration) : 0;
    barEl.style.width = `${ratio * 100}%`;
  };

  const updateHud = (hud: GameHUDState): void => {
    muted = hud.muted;
    syncMuteUi();
    ui.hudScore.textContent = formatInt(hud.score);
    ui.hudBest.textContent = formatInt(hud.bestScore);
    ui.hudDistance.textContent = formatDistance(hud.distance);
    ui.hudSpeed.textContent = formatInt(hud.speedKmh);
    ui.hudAltitude.textContent = hud.altitude.toFixed(1);
    ui.hudLevel.textContent = String(hud.dangerLevel);
    ui.hudLevelBar.style.width = `${clamp01(hud.dangerProgress) * 100}%`;
    ui.hudBiome.textContent = hud.biomeName;
    ui.hudBiome.classList.toggle('biome-desert', hud.biomeId === 'desert');
    ui.hudBiome.classList.toggle('biome-autumn_glade', hud.biomeId === 'autumn_glade');
    ui.hudBiome.classList.toggle('biome-snow', hud.biomeId === 'snow');
    ui.hudBiome.classList.toggle('biome-hell', hud.biomeId === 'hell');
    ui.hudCurrencyIcon.textContent = hud.currencyIcon;
    ui.hudCurrencyName.textContent = hud.currencyName;
    ui.hudPollen.textContent = formatInt(hud.pollen);
    updateBankPills(hud.bankPollen);

    const skillBadge = hud.activeHatSkillBadge?.trim() ?? '';
    ui.hudHatSkill.textContent = skillBadge;
    setHidden(ui.hudHatSkill, skillBadge.length === 0);

    const isFarm = hud.mode === 'farm';
    setHidden(ui.questPanel, isFarm);
    setHidden(ui.farmPanel, !isFarm);
    if (isFarm) {
      ui.farmRunCurrency.textContent = formatInt(hud.runCurrency);
      ui.farmCombo.textContent = `×${hud.farmCombo ?? 0}`;
    } else {
      const chapter = Math.max(1, Math.floor(hud.storyChapter || 1));
      const title = hud.storyChapterTitle?.trim() || 'Histoire';
      ui.storyChapterLabel.textContent = `Ch. ${chapter} · ${title}`;
      ui.storyProgressBar.style.width = `${clamp01(hud.storyProgress ?? 0) * 100}%`;
      const onTrail = hud.onMainTrail !== false;
      ui.storyTrailBadge.textContent = onTrail ? '✨ Sur le sentier' : '🧭 Rejoins le sentier doré';
      ui.storyTrailBadge.classList.toggle('is-on-trail', onTrail);
      ui.storyTrailBadge.classList.toggle('is-off-trail', !onTrail);
    }

    setQuestSlot(ui.questKey, hud.hasKey, hud.keyInserted);
    const medSlots = [ui.questMed0, ui.questMed1, ui.questMed2];
    for (let i = 0; i < medSlots.length; i += 1) {
      const slot = medSlots[i];
      if (!slot) continue;
      setQuestSlot(slot, hud.medallionsCollected > i, hud.medallionsInserted > i);
    }
    ui.questObjective.textContent = hud.questObjective;
    setHidden(ui.cageInsertBanner, !hud.canInsertAtWall);
    setHidden(ui.castleCutsceneOverlay, !hud.castleCutsceneActive);
    const bossVisible = !isFarm && hud.bossActive && hud.state === 'playing' && !hud.castleCutsceneActive;
    setHidden(ui.bossBanner, !bossVisible);
    if (bossVisible) {
      const hpRatio = hud.bossMaxHp > 0 ? clamp01(hud.bossHp / hud.bossMaxHp) : 0;
      ui.bossHpBar.style.width = `${hpRatio * 100}%`;
      ui.bossBanner.classList.toggle('is-defeated', hud.bossDefeated);
      if (hud.bossDefeated) {
        ui.bossHpText.textContent = '👑 REINE MAMAN MYGALE · VAINCUE !';
        ui.bossHpHint.textContent =
          '✅ Insère la Clé & les 3 Médaillons [E] pour libérer les mouches !';
      } else {
        ui.bossHpText.textContent = `👑 REINE MAMAN MYGALE · ${hud.bossHp} / ${hud.bossMaxHp} PV`;
        ui.bossHpHint.textContent = '[F] Dard de Pollen · ou traverse les Cristaux Dorés ✨';
      }
    }

    updatePowerup(
      ui.powerupImmortality,
      ui.powerupImmortalityTime,
      ui.powerupImmortalityBar,
      hud.immortalityTimer,
      PLAYER.IMMORTALITY_DURATION
    );
    updatePowerup(
      ui.powerupMagnet,
      ui.powerupMagnetTime,
      ui.powerupMagnetBar,
      hud.magnetTimer,
      PLAYER.MAGNET_DURATION
    );
    updatePowerup(
      ui.powerupShield,
      ui.powerupShieldTime,
      ui.powerupShieldBar,
      hud.shieldTimer,
      PLAYER.SHIELD_DURATION
    );
    updatePowerup(
      ui.powerupSpeed,
      ui.powerupSpeedTime,
      ui.powerupSpeedBar,
      hud.speedBoostTimer,
      PLAYER.SPEED_BOOST_DURATION
    );

    setHidden(ui.dangerAlert, !hud.stumbleActive);
    if (hud.stumbleActive) {
      ui.dangerBar.style.width = `${clamp01(hud.stumbleTimer) * 100}%`;
    }

    if (hud.webTrapped) {
      const ratio = hud.webTimeMax > 0 ? clamp01(hud.webTimeLeft / hud.webTimeMax) : 0;
      ui.webTimerBar.style.width = `${ratio * 100}%`;
      ui.webTimerText.textContent = formatSeconds(hud.webTimeLeft);
      ui.webCost.textContent = String(hud.webEscapeCost);
      ui.webPollenHave.textContent = String(hud.pollen);
      const canPay = hud.pollen >= hud.webEscapeCost;
      ui.btnPayWeb.disabled = !canPay;
      ui.btnPayWeb.textContent = canPay
        ? `PAYER ${hud.webEscapeCost} TRÉSORS POUR SORTIR`
        : `TRÉSORS INSUFFISANTS (${hud.pollen}/${hud.webEscapeCost})`;
      ui.webHint.textContent = canPay
        ? 'Appuyez sur Espace ou Entrée pour payer et vous libérer'
        : 'Vous n’avez pas assez de Trésors pour vous libérer…';
    }

    drawMinimap(ui.minimap, hud.radarBlips, hud.objectiveAngle, hud.radarTrailPoints ?? []);

    if (hud.state !== currentState) {
      applyState(hud.state);
    }
  };

  const showGameOver = (summary: GameOverSummary): void => {
    gameOverAt = performance.now();
    ui.gameoverReason.textContent = summary.reasonLabel;
    setHidden(ui.gameoverRecord, !summary.isNewBest);
    ui.gameoverScore.textContent = formatInt(summary.score);
    ui.gameoverBest.textContent = formatInt(summary.bestScore);
    ui.gameoverDistance.textContent = formatDistance(summary.distance);
    ui.gameoverPollen.textContent = formatInt(summary.pollen);
    updateBankPills(summary.bankPollen);
    applyState('gameover');
  };

  const showVictory = (summary: VictorySummary): void => {
    ui.victoryBonus.textContent = `+${formatInt(summary.rewardBonus)} Trésors`;
    setHidden(ui.victoryRecord, !summary.isNewBest);
    ui.victoryScore.textContent = formatInt(summary.score);
    ui.victoryBest.textContent = formatInt(summary.bestScore);
    ui.victoryDistance.textContent = formatDistance(summary.distance);
    ui.victoryFlies.textContent = formatInt(summary.fliesFreed);
    ui.victoryTotal.textContent = formatInt(summary.totalCurrency);
    updateBankPills(summary.totalCurrency);
    applyState('victory');
  };

  const spawnFloatingText = (text: string, tone: FloatingTone): void => {
    const node = document.createElement('div');
    node.className = `float-callout float-${tone}`;
    node.textContent = text;
    const offset = ((floatSerial % 5) - 2) * 18;
    floatSerial += 1;
    node.style.marginTop = `${offset}px`;
    ui.floatLayer.appendChild(node);
    window.setTimeout(() => {
      node.remove();
    }, FLOAT_LIFETIME_MS);
  };

  const showBiomeBanner = (info: BiomeDiscoveryInfo): void => {
    const banner = ui.biomeBanner;
    banner.classList.remove('is-live', ...BIOME_BANNER_CLASSES);
    void banner.offsetWidth;
    ui.biomeBannerTag.textContent = info.isNew
      ? 'NOUVEAU PAYSAGE DÉCOUVERT'
      : 'CHANGEMENT DE PAYSAGE';
    ui.biomeBannerTitle.textContent = info.badge || info.name;
    ui.biomeBannerSub.textContent = info.subtitle;
    banner.classList.add(`biome-banner-${info.biomeId}`, 'is-live');
    setHidden(banner, false);
    window.clearTimeout(biomeBannerTimer);
    biomeBannerTimer = window.setTimeout(() => {
      banner.classList.remove('is-live');
      setHidden(banner, true);
    }, BIOME_BANNER_MS);
  };

  const hideStoryBeat = (): void => {
    window.clearTimeout(storyBeatTimer);
    storyBeatTimer = 0;
    ui.storyBanner.classList.remove('is-live', ...STORY_TONE_CLASSES);
    setHidden(ui.storyBanner, true);
  };

  const showStoryBeat = (beat: StoryBeat): void => {
    ui.storyBanner.classList.remove('is-live', ...STORY_TONE_CLASSES);
    void ui.storyBanner.offsetWidth;
    ui.storySpeakerIcon.textContent = beat.speakerIcon;
    ui.storySpeaker.textContent = beat.speaker;
    ui.storyChapter.textContent = beat.chapter;
    ui.storyText.textContent = beat.text;
    ui.storyBanner.classList.add(`story-tone-${beat.tone}`, 'is-live');
    setHidden(ui.storyBanner, false);
    window.clearTimeout(storyBeatTimer);
    storyBeatTimer = window.setTimeout(() => {
      hideStoryBeat();
    }, beat.durationMs ?? STORY_BEAT_DEFAULT_MS);
  };

  const applyModeSelector = (mode: GameMode): void => {
    selectedMode = mode;
    const storyActive = mode === 'story';
    ui.btnModeStory.classList.toggle('is-active', storyActive);
    ui.btnModeFarm.classList.toggle('is-active', !storyActive);
    ui.btnModeStory.setAttribute('aria-pressed', storyActive ? 'true' : 'false');
    ui.btnModeFarm.setAttribute('aria-pressed', storyActive ? 'false' : 'true');
    ui.btnPlay.textContent = storyActive ? "LANCER L'HISTOIRE" : 'LANCER LE FARM';
  };

  const selectMode = (mode: GameMode): void => {
    applyModeSelector(mode);
    engine.setGameMode(mode);
  };

  const isDevCodeOpen = (): boolean => !ui.overlayDevCode.classList.contains('is-hidden');

  const closeDevPanel = (): void => {
    setHidden(ui.devPanel, true);
  };

  const openDevPanel = (): void => {
    setHidden(ui.devPanel, false);
  };

  const toggleDevPanel = (): void => {
    setHidden(ui.devPanel, !ui.devPanel.classList.contains('is-hidden'));
  };

  const closeDevCodeModal = (): void => {
    setHidden(ui.overlayDevCode, true);
    ui.devCodeInput.value = '';
    ui.devCodeError.textContent = '';
  };

  const openDevCodeModal = (): void => {
    ui.devCodeInput.value = '';
    ui.devCodeError.textContent = '';
    setHidden(ui.overlayDevCode, false);
    ui.devCodeInput.focus();
  };

  const unlockDevMode = (): void => {
    devUnlocked = true;
    setHidden(ui.btnDevToggle, false);
    closeDevCodeModal();
    openDevPanel();
    engine.playDevUnlockSound();
    spawnFloatingText('🔓 MODE DÉVELOPPEUR ACTIVÉ !', 'gold');
  };

  const requestDevAccess = (): void => {
    if (!devUnlocked) {
      openDevCodeModal();
      return;
    }
    toggleDevPanel();
  };

  const submitDevCode = (): void => {
    const typed = ui.devCodeInput.value.trim().toLowerCase();
    if (typed !== DEV_CODE) {
      ui.devCodeError.textContent = 'Code incorrect';
      ui.devCodeInput.focus();
      ui.devCodeInput.select();
      return;
    }
    unlockDevMode();
  };

  const refreshShopIfVisible = (): void => {
    if (engine.getState() === 'shop' || !ui.overlayShop.classList.contains('is-hidden')) {
      refreshShop();
    } else {
      updateBankPills(engine.getShopState().bankPollen);
    }
  };

  const renderSwipeTrail = (trail: SwipeTrail): void => {
    ui.swipeLine.setAttribute('x1', String(trail.x1));
    ui.swipeLine.setAttribute('y1', String(trail.y1));
    ui.swipeLine.setAttribute('x2', String(trail.x2));
    ui.swipeLine.setAttribute('y2', String(trail.y2));
    ui.swipeOrigin.setAttribute('cx', String(trail.x1));
    ui.swipeOrigin.setAttribute('cy', String(trail.y1));
    ui.swipeTip.setAttribute('cx', String(trail.x2));
    ui.swipeTip.setAttribute('cy', String(trail.y2));
    ui.swipeTrail.classList.remove('is-live');
    void ui.swipeTrail.getBoundingClientRect();
    ui.swipeTrail.classList.add('is-live');
    window.clearTimeout(swipeClearTimer);
    swipeClearTimer = window.setTimeout(() => {
      ui.swipeTrail.classList.remove('is-live');
    }, 430);
  };

  const callbacks: GameCallbacks = {
    onHudUpdate: updateHud,
    onStateChange: applyState,
    onGameOver: showGameOver,
    onVictory: showVictory,
    onFloatingText: spawnFloatingText,
    onBiomeChange: showBiomeBanner,
    onStoryBeat: showStoryBeat,
  };

  const engine = new GameEngine(ui.gameContainer, callbacks, renderSwipeTrail);
  applyModeSelector(selectedMode);
  engine.setGameMode(selectedMode);

  const refreshShop = (): void => {
    renderShop(engine.getShopState());
  };
  refreshShopUi = refreshShop;

  const openShop = (): void => {
    engine.openShop();
    if (engine.getState() !== 'shop') return;
    ui.shopFeedback.textContent = '';
    refreshShop();
    applyState('shop');
  };

  const startFromMenu = (): void => {
    if (engine.getState() !== 'menu') return;
    suppressMenuFlash = true;
    hideStoryBeat();
    engine.start(selectedMode);
    suppressMenuFlash = false;
  };

  const startFromShop = (): void => {
    if (engine.getState() !== 'shop') return;
    suppressMenuFlash = true;
    hideStoryBeat();
    engine.start(selectedMode);
    suppressMenuFlash = false;
  };

  const restartRun = (): void => {
    suppressMenuFlash = true;
    engine.restart();
    suppressMenuFlash = false;
  };

  const replayIfReady = (): void => {
    if (engine.getState() !== 'gameover') return;
    if (performance.now() - gameOverAt < GAMEOVER_GUARD_MS) return;
    restartRun();
  };

  const toggleMute = (): void => {
    muted = engine.toggleMute();
    syncMuteUi();
  };

  const buyShopItem = (id: string): void => {
    if (engine.getState() !== 'shop') return;

    let message = '';
    if (activeTab === 'player' && isPlayerSpeciesId(id)) {
      message = engine.buyOrEquipPlayerSpecies(id).message;
    } else if (activeTab === 'chaser' && isChaserSpeciesId(id)) {
      message = engine.buyOrEquipChaserSpecies(id).message;
    } else if (activeTab === 'hats' && isHatId(id)) {
      message = engine.buyOrEquipHat(id, hatTarget).message;
    } else {
      return;
    }

    ui.shopFeedback.textContent = message;
    refreshShop();
  };

  ui.btnModeStory.addEventListener('click', (event) => {
    event.stopPropagation();
    selectMode('story');
  });
  ui.btnModeFarm.addEventListener('click', (event) => {
    event.stopPropagation();
    selectMode('farm');
  });
  ui.btnPlay.addEventListener('click', (event) => {
    event.stopPropagation();
    startFromMenu();
  });
  ui.btnShopMenu.addEventListener('click', (event) => {
    event.stopPropagation();
    openShop();
  });
  ui.btnShopGameOver.addEventListener('click', (event) => {
    event.stopPropagation();
    openShop();
  });
  ui.btnShopClose.addEventListener('click', (event) => {
    event.stopPropagation();
    engine.closeShop();
    updateBankPills(engine.getShopState().bankPollen);
  });
  ui.btnShopPlay.addEventListener('click', (event) => {
    event.stopPropagation();
    startFromShop();
  });
  ui.tabPlayer.addEventListener('click', (event) => {
    event.stopPropagation();
    setTabActive('player');
    refreshShop();
  });
  ui.tabChaser.addEventListener('click', (event) => {
    event.stopPropagation();
    setTabActive('chaser');
    refreshShop();
  });
  ui.tabHats.addEventListener('click', (event) => {
    event.stopPropagation();
    setTabActive('hats');
    refreshShop();
  });
  ui.hatTargetPlayer.addEventListener('click', (event) => {
    event.stopPropagation();
    setHatTarget('player');
    refreshShop();
  });
  ui.hatTargetChaser.addEventListener('click', (event) => {
    event.stopPropagation();
    setHatTarget('chaser');
    refreshShop();
  });
  ui.shopGrid.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const card = target.closest<HTMLElement>('.shop-item');
    const id = card?.dataset.id;
    if (!id) return;
    event.stopPropagation();
    buyShopItem(id);
  });
  ui.btnPause.addEventListener('click', (event) => {
    event.stopPropagation();
    engine.togglePause();
  });
  ui.btnMute.addEventListener('click', (event) => {
    event.stopPropagation();
    toggleMute();
  });
  ui.btnResume.addEventListener('click', (event) => {
    event.stopPropagation();
    engine.resume();
  });
  ui.btnShopPause.addEventListener('click', (event) => {
    event.stopPropagation();
    openShop();
  });
  ui.btnRestartPause.addEventListener('click', (event) => {
    event.stopPropagation();
    restartRun();
  });
  ui.btnMutePause.addEventListener('click', (event) => {
    event.stopPropagation();
    toggleMute();
  });
  ui.btnPayWeb.addEventListener('click', (event) => {
    event.stopPropagation();
    engine.payToEscapeWeb();
  });
  ui.btnGiveUpWeb.addEventListener('click', (event) => {
    event.stopPropagation();
    engine.giveUpWeb();
  });
  ui.btnReplay.addEventListener('click', (event) => {
    event.stopPropagation();
    replayIfReady();
  });
  ui.btnInsertCage.addEventListener('click', (event) => {
    event.stopPropagation();
    if (engine.getState() !== 'playing') return;
    engine.insertArtifactsAtCage();
  });
  ui.btnVictoryEndless.addEventListener('click', (event) => {
    event.stopPropagation();
    if (engine.getState() !== 'victory') return;
    selectedMode = 'farm';
    applyModeSelector('farm');
    hideStoryBeat();
    engine.start('farm');
  });
  ui.btnVictoryShop.addEventListener('click', (event) => {
    event.stopPropagation();
    openShop();
  });
  ui.btnVictoryReplay.addEventListener('click', (event) => {
    event.stopPropagation();
    if (engine.getState() !== 'victory') return;
    restartRun();
  });

  const stopDevPanelEvent = (event: Event): void => {
    event.stopPropagation();
  };
  for (const eventName of [
    'mousedown',
    'mouseup',
    'pointerdown',
    'pointerup',
    'pointermove',
    'click',
    'wheel',
    'contextmenu',
  ] as const) {
    ui.devPanel.addEventListener(eventName, stopDevPanelEvent);
  }

  ui.btnDevMenu.addEventListener('click', (event) => {
    event.stopPropagation();
    requestDevAccess();
  });
  ui.btnDevPause.addEventListener('click', (event) => {
    event.stopPropagation();
    requestDevAccess();
  });
  ui.btnDevToggle.addEventListener('click', (event) => {
    event.stopPropagation();
    requestDevAccess();
  });
  ui.btnDevClose.addEventListener('click', (event) => {
    event.stopPropagation();
    closeDevPanel();
  });
  ui.btnDevCodeSubmit.addEventListener('click', (event) => {
    event.stopPropagation();
    submitDevCode();
  });
  ui.btnDevCodeCancel.addEventListener('click', (event) => {
    event.stopPropagation();
    closeDevCodeModal();
  });
  ui.devCodeInput.addEventListener('keydown', (event) => {
    event.stopPropagation();
    if (event.key === 'Enter') {
      event.preventDefault();
      submitDevCode();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      closeDevCodeModal();
    }
  });
  ui.devCodeInput.addEventListener('keyup', (event) => {
    event.stopPropagation();
  });
  ui.devPanel.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const button = target.closest<HTMLButtonElement>('button');
    if (!button || button === ui.btnDevClose) return;

    const currency = button.dataset.devCurrency;
    if (currency) {
      const amount = Number(currency);
      if (Number.isFinite(amount) && amount > 0) {
        engine.devAddCurrency(amount);
        refreshShopIfVisible();
      }
      return;
    }

    const action = button.dataset.devAction;
    if (action === 'medallion') {
      engine.devGiveMedallion();
      return;
    }
    if (action === 'defeat-boss') {
      engine.devDefeatBoss();
      return;
    }
    if (action === 'key') {
      engine.devGiveKey();
      return;
    }
    if (action === 'all-artifacts') {
      engine.devGiveAllArtifacts();
      return;
    }
    if (action === 'boss') {
      engine.devTeleportToBoss();
      return;
    }

    const biome = button.dataset.devBiome;
    if (biome && isBiomeId(biome)) {
      engine.devTeleportBiome(biome);
      return;
    }

    const powerup = button.dataset.devPowerup;
    if (powerup && isDevPowerup(powerup)) {
      engine.devTriggerPowerup(powerup);
    }
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (isTypingTarget(event.target) || isTypingTarget(document.activeElement)) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key.length !== 1 || !/^[a-zA-Z]$/.test(event.key)) return;
    devKeyBuffer = `${devKeyBuffer}${event.key.toLowerCase()}`.slice(-DEV_BUFFER_MAX);
    if (!devKeyBuffer.endsWith(DEV_CODE)) return;
    devKeyBuffer = '';
    unlockDevMode();
  });

  window.addEventListener(
    'keydown',
    (event) => {
      if (event.repeat) return;

      if (devUnlocked && event.key === 'F9') {
        event.preventDefault();
        event.stopImmediatePropagation();
        toggleDevPanel();
        return;
      }

      const typing = isTypingTarget(event.target) || isTypingTarget(document.activeElement);
      if (isDevCodeOpen()) {
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopImmediatePropagation();
          closeDevCodeModal();
          return;
        }
        if ((event.key === 'Enter' || event.key === ' ') && !typing) {
          event.preventDefault();
          event.stopImmediatePropagation();
          if (event.key === 'Enter') submitDevCode();
          return;
        }
        if (!typing) {
          event.stopImmediatePropagation();
          return;
        }
        return;
      }

      if (typing) return;

      const key = event.key.toLowerCase();

      if (key === 'm') {
        event.stopImmediatePropagation();
        toggleMute();
        return;
      }

      if (key === 'e' && engine.getState() === 'playing') {
        event.preventDefault();
        event.stopImmediatePropagation();
        engine.insertArtifactsAtCage();
        return;
      }

      if (key === 'escape' && engine.getState() === 'shop') {
        event.preventDefault();
        event.stopImmediatePropagation();
        engine.closeShop();
        updateBankPills(engine.getShopState().bankPollen);
        return;
      }

      const isConfirm = key === ' ' || key === 'enter';
      if (!isConfirm) return;

      const state = engine.getState();
      if (state === 'menu' && key === 'enter') {
        event.preventDefault();
        startFromMenu();
      } else if (state === 'trapped') {
        event.preventDefault();
        engine.payToEscapeWeb();
      } else if (state === 'gameover') {
        event.preventDefault();
        replayIfReady();
      }
    },
    true
  );

  applyState(engine.getState());
  updateBankPills(engine.getShopState().bankPollen);
  syncMuteUi();
}

boot();
