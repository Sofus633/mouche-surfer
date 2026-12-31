import * as THREE from 'three';
import { DIMENSIONS, PLAYER, QUEST, SPEED, WORLD } from './constants';
import type {
  BiomeId,
  DefeatReason,
  GameCallbacks,
  GameHUDState,
  GameMode,
  GameOverSummary,
  GameState,
  RadarBlip,
  StoryBeat,
  VictorySummary,
} from './types';
import {
  BIOME_THEMES,
  DUNGEON_CENTER_X,
  OpenWorldForest,
  STORY_ARTIFACT_Z,
  getStoryBiomeAtZ,
  getStoryTrailX,
} from './openWorld';
import {
  DUNGEON_ARENA_Z,
  DUNGEON_CORRIDOR_END_Z,
  DUNGEON_START_Z,
  LavaDungeon,
} from './models/dungeon';
import { SoundEngine } from './audio';
import { InputController, type InputAction, type SwipeTrail } from './input';
import { isCurrencyKind, type GameCollectible, type GameObstacle } from './models/obstacles';
import { MamaSanctuary } from './models/sanctuary';
import {
  ShopManager,
  getHatSkill,
  type ChaserSpeciesId,
  type HatId,
  type PlayerSpeciesId,
  type ShopActionResult,
  type ShopState,
} from './shop';
import { FlyCharacter } from './models/fly';
import { BabyTarantula } from './models/tarantula';

const LABELS: Record<DefeatReason, string> = {
  tarantula: 'Rattrapé par le bébé mygale géant !',
  trunk: "Percuté un tronc d'arbre géant !",
  moving_trunk: 'Écrasé par un tronc roulant !',
  branch: 'Collision avec une branche de la forêt !',
  deer: 'Collision avec un cerf de la forêt !',
  web: "Piégé dans une toile d'araignée ! Le bébé mygale vous a attrapé !",
  bramble: 'Pris dans un piège de ronces !',
  spore: 'Empoisonné par des spores toxiques !',
  hard_obstacle: 'Bloqué par un obstacle géant de la forêt !',
  cactus: 'Piqué par un cactus géant du désert !',
  eruptor: 'Percuté un obstacle jaillissant du sol !',
  mama_spider: 'Vaincu par la Reine Maman Mygale (Boss Final) !',
  ice: 'Percuté un obstacle de glace !',
  fire: 'Brûlé dans le Château de Lave de la Reine Mygale !',
  bird: 'Attrapé en plein vol par un oiseau prédateur !',
};

const CHAPTER_TITLES: readonly string[] = [
  'Chapitre 1 — La Forêt des Malentendus',
  'Chapitre 2 — Le Désert Doré',
  'Chapitre 3 — Les Neiges des Sceaux',
  'Chapitre 4 — La Clairière de la Vérité',
  'Chapitre 5 — Le Donjon de l\'Enfer',
];

const BIOME_ORDER: readonly BiomeId[] = ['forest', 'desert', 'snow', 'autumn_glade', 'hell'];

function isHardKind(kind: GameObstacle['kind']): boolean {
  return (
    kind === 'stacked_trunks' ||
    kind === 'swinging_log' ||
    kind === 'thorn_gate' ||
    kind === 'desert_ruins' ||
    kind === 'snow_ice_arch' ||
    kind === 'hell_fire_arch'
  );
}

function isTrunkKind(kind: GameObstacle['kind']): boolean {
  return kind === 'static_trunk' || kind === 'ramp_trunk' || kind === 'moving_trunk';
}

export class GameEngine {
  private container: HTMLElement;
  private callbacks: GameCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(64, 1, 0.1, 360);
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private world = new OpenWorldForest();
  private fly = new FlyCharacter();
  private spider = new BabyTarantula();
  private sound = new SoundEngine();
  private shop = new ShopManager();
  private input: InputController;

  private particles: Array<{ mesh: THREE.Mesh; life: number; velocity: THREE.Vector3 }> = [];

  private state: GameState = 'menu';
  private x = 0;
  private y = PLAYER.BASE_Y;
  private z = 0;
  private yaw = 0; // 0 faces -Z
  private vy = 0;
  private currentSpeed = SPEED.CRUISE;
  private bankAngle = 0;

  private spiderX = 0;
  private spiderY = 0;
  private spiderZ = 8;
  private spiderYaw = 0;

  private trappedWeb: GameObstacle | null = null;
  private webEscapeCount = 0;
  private webTimeLeft = 0;

  private playTime = 0;
  private dangerLevel = 1;
  private dangerProgress = 0;
  private biomeIndex = 0;
  private discoveredBiomes = new Set<BiomeId>();
  private biomePulseTimer = 0;
  private currentBiome: BiomeId = 'forest';
  private ambushTimer = 9;

  private diveTimer = 0;
  private stumbleTimer = 0;
  private shieldTimer = 0;
  private magnetTimer = 0;
  private immortalityTimer = 0;
  private immortalTrailTimer = 0;
  private speedBoostTimer = 0;
  private invulnTimer = 0;
  private boostTrailTimer = 0;

  private score = 0;
  private runCurrency = 0;
  private distance = 0;

  private hasKey = false;
  private medallionsCollected = 0;
  private keyInserted = false;
  private medallionsInserted = 0;
  private nextArtifactStep = 0; // 0..2 = medallions, 3 = golden key, 4 = all found
  private activeArtifact: GameCollectible | null = null;
  private sanctuary: MamaSanctuary | null = null;
  private endlessMode = false;
  private nearCageWall = false;
  private canInsertAtWall = false;
  private victoryTimer = 0;
  private bestScore = Number(localStorage.getItem('mouche_surfer_best_score') || 0);

  private lastTime = 0;
  private raf = 0;
  private elapsed = 0;
  private shake = 0;

  private gameMode: GameMode = 'story';
  private shopReturnState: GameState = 'menu';
  private storyArtifacts: GameCollectible[] = [];
  private dungeon: LavaDungeon | null = null;
  private emittedStoryBeats = new Set<string>();
  private storyChapter = 1;
  private hasMovedThisRun = false;
  private farmCombo = 0;
  private farmStreak = 0;
  private farmComboTimer = 0;
  private autoShieldTimer = 0;
  private appliedSpecies: PlayerSpeciesId | null = null;
  private appliedHat: HatId | null = null;
  private castleCutsceneTimer = 0;
  private castleCutsceneDone = false;
  private bossBolts: Array<{
    mesh: THREE.Mesh;
    vx: number;
    vy: number;
    vz: number;
    life: number;
  }> = [];
  private bossShootCooldown = 0;
  private inArenaFlag = false;

  private readonly resize = (): void => {
    const w = this.container.clientWidth || 1;
    const h = this.container.clientHeight || 1;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  };

  constructor(
    container: HTMLElement,
    callbacks: GameCallbacks,
    onSwipeVisual?: (trail: SwipeTrail) => void
  ) {
    this.container = container;
    this.callbacks = callbacks;

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.24;
    container.appendChild(this.renderer.domElement);

    // Bright sunlit forest sky & gentle mist
    this.scene.background = new THREE.Color(WORLD.SKY_COLOR);
    this.scene.fog = new THREE.FogExp2(WORLD.FOG_COLOR, WORLD.FOG_DENSITY);

    this.hemiLight = new THREE.HemisphereLight(0xc8f0ff, 0x3f7540, 1.55);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff1cf, 2.35);
    this.sunLight.position.set(-18, 34, 18);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.left = -36;
    this.sunLight.shadow.camera.right = 36;
    this.sunLight.shadow.camera.top = 36;
    this.sunLight.shadow.camera.bottom = -36;
    this.sunLight.shadow.camera.near = 1;
    this.sunLight.shadow.camera.far = 110;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    const fill = new THREE.DirectionalLight(0xd8f8ec, 0.75);
    fill.position.set(16, 14, -10);
    this.scene.add(fill);

    const shopState = this.shop.getState();
    this.fly.setSpecies(shopState.equippedPlayerSpecies);
    this.fly.setHat(shopState.equippedPlayerHat);
    this.appliedSpecies = shopState.equippedPlayerSpecies;
    this.appliedHat = shopState.equippedPlayerHat;
    this.spider.setSpecies(shopState.equippedChaserSpecies);
    this.spider.setHat(shopState.equippedChaserHat);

    this.scene.add(this.world.group, this.fly.group, this.spider.group);

    this.input = new InputController(container, (a) => this.handleInput(a), onSwipeVisual);
    window.addEventListener('resize', this.resize);
    this.resize();
    this.resetRun();
    this.setCamera(0.016);
    this.loop(0);
  }

  public getGameMode(): GameMode {
    return this.gameMode;
  }

  public setGameMode(mode: GameMode): void {
    if (this.gameMode === mode) return;
    this.gameMode = mode;
    if (this.state === 'menu') this.resetRun();
    this.syncPlayerSpeciesForMode();
    this.emitHud();
  }

  private syncPlayerSpeciesForMode(s: GameState = this.state): void {
    const shopState = this.shop.getState();
    const equipped = shopState.equippedPlayerSpecies;
    const runVisible = s !== 'menu' && s !== 'shop';
    const species: PlayerSpeciesId =
      this.gameMode === 'story' && runVisible && equipped === 'fly' ? 'bee' : equipped;
    const speciesChanged = species !== this.appliedSpecies;
    if (speciesChanged) {
      this.fly.setSpecies(species);
      this.appliedSpecies = species;
    }
    if (speciesChanged || this.appliedHat !== shopState.equippedPlayerHat) {
      this.fly.setHat(shopState.equippedPlayerHat);
      this.appliedHat = shopState.equippedPlayerHat;
    }
  }

  public start(mode?: GameMode): void {
    if (mode) this.gameMode = mode;
    this.sound.unlock();
    this.resetRun();
    this.setState('playing');
    this.enterBiome('forest', 0, false);
  }

  public pause(): void {
    if (this.state === 'playing') {
      this.input.resetHeld();
      this.setState('paused');
    }
  }

  public resume(): void {
    if (this.state === 'paused') {
      this.input.resetHeld();
      this.setState('playing');
    }
  }

  public togglePause(): void {
    if (this.state === 'paused') this.resume();
    else if (this.state === 'playing') this.pause();
  }

  public restart(): void {
    this.sound.unlock();
    this.resetRun();
    this.setState('playing');
  }

  public toggleMute(): boolean {
    return this.sound.toggleMute();
  }

  public getState(): GameState {
    return this.state;
  }

  public getWebEscapeCost(): number {
    const base = PLAYER.WEB_ESCAPE_BASE_COST + this.webEscapeCount * PLAYER.WEB_ESCAPE_COST_STEP;
    const skill = getHatSkill(this.shop.getState().equippedPlayerHat);
    if (skill.webCostMultiplier === 1) return base;
    return Math.max(2, Math.round(base * skill.webCostMultiplier));
  }

  public payToEscapeWeb(): boolean {
    if (this.state !== 'trapped') return false;
    const cost = this.getWebEscapeCost();
    if (this.shop.getState().bankPollen < cost) return false;
    this.shop.spendPollen(cost);
    this.webEscapeCount++;
    if (this.trappedWeb) {
      this.world.removeObstacle(this.trappedWeb);
      this.burst(this.trappedWeb.x, this.trappedWeb.centerY, this.trappedWeb.z, 0xffffff, 18);
      this.trappedWeb = null;
    }

    this.webTimeLeft = 0;
    this.invulnTimer = PLAYER.INVULN_AFTER_ESCAPE;
    this.stumbleTimer = 0;

    // Push spider back slightly if it crept too close while trapped
    const dx = this.spiderX - this.x;
    const dz = this.spiderZ - this.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 7.5) {
      const nx = dist > 0.01 ? dx / dist : Math.sin(this.yaw);
      const nz = dist > 0.01 ? dz / dist : Math.cos(this.yaw);
      this.spiderX = this.x + nx * 8.0;
      this.spiderZ = this.z + nz * 8.0;
    }

    this.sound.playWebEscape();
    this.callbacks.onFloatingText(`LIBÉRÉ ! (-${cost} Trésors)`, 'gold');
    this.setState('playing');
    return true;
  }

  public continueEndless(): void {
    if (this.state !== 'victory') return;
    this.endlessMode = true;
    this.activeArtifact = null;
    this.input.resetHeld();
    this.fly.group.position.set(this.x, this.y, this.z);
    this.fly.group.rotation.set(0, this.yaw, 0);
    this.spiderX = this.x + Math.sin(this.yaw) * 30;
    this.spiderZ = this.z + Math.cos(this.yaw) * 30;
    this.spiderY = 0;
    this.invulnTimer = PLAYER.INVULN_AFTER_ESCAPE;
    this.setState('playing');
  }

  public insertArtifactsAtCage(): boolean {
    const sanctuary = this.sanctuary;
    if (!sanctuary || sanctuary.isOpened || !sanctuary.isDefeated || !this.canInsertAtWall) {
      return false;
    }
    const wall = sanctuary.getWallWorldPos();
    let inserted = false;
    if (this.hasKey && !this.keyInserted) {
      this.keyInserted = true;
      sanctuary.insertKey();
      this.callbacks.onFloatingText('CLÉ INSÉRÉE ! 🔑', 'gold');
      inserted = true;
    }
    while (this.medallionsInserted < this.medallionsCollected) {
      sanctuary.insertMedallion(this.medallionsInserted);
      this.medallionsInserted++;
      this.callbacks.onFloatingText(
        `MÉDAILLON INSÉRÉ ! (${this.medallionsInserted}/${QUEST.MEDALLIONS_REQUIRED}) 🏅`,
        'gold'
      );
      inserted = true;
    }
    if (!inserted) return false;
    this.sound.playArtifactInsert();
    this.burst(wall.x, 2.4, wall.z, 0xffd54a, 24);
    this.canInsertAtWall = false;
    if (this.keyInserted && this.medallionsInserted >= QUEST.MEDALLIONS_REQUIRED) {
      this.triggerVictory();
    }
    return true;
  }

  private triggerVictory(): void {
    const sanctuary = this.sanctuary;
    if (!sanctuary) return;
    sanctuary.openCage();
    this.score += 2000;
    this.shop.addPollen(QUEST.VICTORY_CURRENCY_BONUS);
    const finalScore = Math.floor(this.score);
    const isNewBest = finalScore > this.bestScore;
    if (isNewBest) {
      this.bestScore = finalScore;
      localStorage.setItem('mouche_surfer_best_score', String(this.bestScore));
    }
    this.sound.setRunningState(false, 0, false);
    this.sound.playVictoryFanfare();
    const mama = sanctuary.getMamaWorldPos();
    for (let i = 0; i < 5; i++) {
      this.burst(
        mama.x + (Math.random() - 0.5) * 6,
        mama.y + 1 + Math.random() * 3,
        mama.z + (Math.random() - 0.5) * 6,
        i % 2 === 0 ? 0xffd54a : 0xfff3a1,
        18
      );
    }
    this.nearCageWall = false;
    this.canInsertAtWall = false;
    if (this.gameMode === 'story') {
      this.emitStoryBeat({
        id: 'reconcile',
        chapter: 'Épilogue — La Réconciliation',
        speaker: 'Abeille Dorée, Bébé Mygale & Reine Maman Mygale',
        speakerIcon: '💛',
        text: "Les mouches libérées s'envolent ! Abeille Dorée comprend enfin : Maman Mygale les protégeait des oiseaux prédateurs. Bébé Mygale et sa Reine de maman la serrent dans leurs pattes — le malentendu est dissipé, et tout le monde repart ensemble sous le soleil !",
        tone: 'reconcile',
        durationMs: 9000,
      });
    }
    this.state = 'victory';
    this.input.resetHeld();
    this.callbacks.onStateChange('victory');
    const summary: VictorySummary = {
      score: finalScore,
      bestScore: this.bestScore,
      isNewBest,
      distance: Math.floor(this.distance),
      runCurrency: this.runCurrency,
      totalCurrency: this.shop.getState().bankPollen,
      rewardBonus: QUEST.VICTORY_CURRENCY_BONUS,
      fliesFreed: 12,
    };
    this.callbacks.onVictory(summary);
    this.emitHud();
  }

  private ensureStoryBoss(): void {
    if (this.gameMode !== 'story') return;
    if (!this.dungeon) {
      this.dungeon = new LavaDungeon(DUNGEON_CENTER_X);
      this.scene.add(this.dungeon.group);
    }
    if (this.sanctuary && this.sanctuary.isOpened) {
      this.sanctuary.group.removeFromParent();
      this.sanctuary = null;
    }
    if (!this.sanctuary) {
      this.sanctuary = new MamaSanctuary(DUNGEON_CENTER_X, DUNGEON_ARENA_Z, Math.PI);
      this.scene.add(this.sanctuary.group);
    }
  }

  private emitStoryBeat(beat: StoryBeat): void {
    if (this.emittedStoryBeats.has(beat.id)) return;
    this.emittedStoryBeats.add(beat.id);
    this.callbacks.onStoryBeat(beat);
  }

  private updateStoryChapter(): void {
    const biome = getStoryBiomeAtZ(this.z);
    const idx = Math.max(0, BIOME_ORDER.indexOf(biome));
    this.storyChapter = idx + 1;
    const title = CHAPTER_TITLES[idx];
    if (biome === 'forest') {
      this.emitStoryBeat({
        id: 'ch1',
        chapter: title,
        speaker: 'Abeille Dorée',
        speakerIcon: '🐝',
        text: "Maman Mygale a enfermé mes amies mouches dans sa cage ! Je ne lui pardonnerai jamais… Mais Bébé Mygale me poursuit : il veut me dire la vérité !",
        tone: 'story',
        durationMs: 8000,
      });
    } else if (biome === 'desert') {
      this.emitStoryBeat({
        id: 'ch2',
        chapter: title,
        speaker: 'Bébé Mygale',
        speakerIcon: '🕷️',
        text: "Attends ! Il y a eu un malentendu ! Maman n'est pas méchante… Laisse-moi t'expliquer en traversant le Désert Doré !",
        tone: 'story',
        durationMs: 7500,
      });
    } else if (biome === 'snow') {
      this.emitStoryBeat({
        id: 'ch3',
        chapter: title,
        speaker: 'Abeille Dorée',
        speakerIcon: '🐝',
        text: "Ces médaillons lumineux… ce ne sont pas des armes, mais des sceaux de protection ! Bébé Mygale disait peut-être vrai…",
        tone: 'hope',
        durationMs: 7500,
      });
    } else if (biome === 'autumn_glade') {
      this.emitStoryBeat({
        id: 'ch4',
        chapter: title,
        speaker: 'Abeille Dorée',
        speakerIcon: '🐝',
        text: "Je comprends enfin ! Maman Mygale a enfermé les mouches dans le Donjon uniquement pour les protéger des oiseaux prédateurs !",
        tone: 'hope',
        durationMs: 8000,
      });
    } else if (this.z <= DUNGEON_START_Z + 12) {
      this.emitStoryBeat({
        id: 'ch5',
        chapter: title,
        speaker: 'Narrateur',
        speakerIcon: '🏰',
        text: "Vous entrez dans le Donjon de l'Enfer ! Esquivez les herses et les jets de flammes pour atteindre la Salle du Trône !",
        tone: 'boss',
        durationMs: 8000,
      });
    }
  }

  private enterBiome(biome: BiomeId, biomeIdx: number, forceRegen = false): void {
    const isNew = !this.discoveredBiomes.has(biome);
    this.discoveredBiomes.add(biome);
    this.biomeIndex = biomeIdx;
    this.currentBiome = biome;
    const theme = BIOME_THEMES[biome];
    if (forceRegen) {
      this.world.forceRegenerateBiome(biome, this.x, this.z, this.dangerLevel);
      if (this.scene.background instanceof THREE.Color) this.scene.background.setHex(theme.sky);
      if (this.scene.fog instanceof THREE.FogExp2) {
        this.scene.fog.color.setHex(theme.fog);
        this.scene.fog.density = theme.fogDensity;
      }
      this.sunLight.color.setHex(theme.sun);
      this.hemiLight.color.setHex(theme.hemiTop);
      this.hemiLight.groundColor.setHex(theme.hemiBottom);
    } else {
      this.world.setBiome(biome, this.x, this.z, this.dangerLevel);
    }
    this.biomePulseTimer = 0.85;
    const colors: Record<BiomeId, number> = {
      forest: 0x5ef2a5,
      desert: 0xffd166,
      snow: 0x9ce8ff,
      autumn_glade: 0xff8c42,
      hell: 0xff451f,
    };
    const color = colors[biome];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(0.09, 6, 5),
        new THREE.MeshBasicMaterial({ color })
      );
      m.position.set(this.x + Math.cos(a) * 1.4, this.y, this.z + Math.sin(a) * 1.4);
      this.scene.add(m);
      this.particles.push({
        mesh: m,
        life: 0.8,
        velocity: new THREE.Vector3(Math.cos(a) * 3.2, 1.2, Math.sin(a) * 3.2),
      });
    }
    this.sound.playBiomeChange();
    this.callbacks.onBiomeChange({
      biomeId: biome,
      name: theme.name,
      badge: theme.badge,
      subtitle: theme.subtitle,
      isNew,
    });
  }

  // ---------- Developer mode API ----------
  public playDevUnlockSound(): void {
    this.sound.unlock();
    this.sound.playDevUnlock();
  }

  public devAddCurrency(amount: number): void {
    this.shop.addPollen(amount);
    this.sound.playPollen();
    this.callbacks.onFloatingText(`+${amount} Trésors (DEV) !`, 'gold');
    this.emitHud();
  }

  private refreshActiveArtifact(): void {
    this.activeArtifact = this.storyArtifacts[0] ?? null;
    this.nextArtifactStep =
      this.medallionsCollected < QUEST.MEDALLIONS_REQUIRED
        ? this.medallionsCollected
        : this.hasKey
          ? 4
          : QUEST.MEDALLIONS_REQUIRED;
  }

  private takeStoryArtifact(kind: 'artifact_key' | 'artifact_medallion'): void {
    const idx = this.storyArtifacts.findIndex((a) => a.kind === kind);
    if (idx < 0) return;
    const [art] = this.storyArtifacts.splice(idx, 1);
    this.world.removeCollectible(art);
  }

  public devGiveMedallion(): void {
    if (this.medallionsCollected < QUEST.MEDALLIONS_REQUIRED) {
      this.medallionsCollected++;
      this.takeStoryArtifact('artifact_medallion');
      this.refreshActiveArtifact();
      this.ensureStoryBoss();
      this.sound.playArtifactFound();
      this.callbacks.onFloatingText(
        `MÉDAILLON (DEV) ! (${this.medallionsCollected}/${QUEST.MEDALLIONS_REQUIRED}) 🏅`,
        'gold'
      );
    } else {
      this.callbacks.onFloatingText('Tous les médaillons sont déjà acquis (DEV)', 'gold');
    }
    this.emitHud();
  }

  public devGiveKey(): void {
    this.hasKey = true;
    this.takeStoryArtifact('artifact_key');
    this.refreshActiveArtifact();
    this.ensureStoryBoss();
    this.sound.playArtifactFound();
    this.callbacks.onFloatingText('CLÉ DORÉE (DEV) ! 🔑', 'gold');
    this.emitHud();
  }

  public devGiveAllArtifacts(): void {
    this.medallionsCollected = QUEST.MEDALLIONS_REQUIRED;
    this.hasKey = true;
    for (const a of this.storyArtifacts) this.world.removeCollectible(a);
    this.storyArtifacts = [];
    this.refreshActiveArtifact();
    this.ensureStoryBoss();
    this.sound.playArtifactFound();
    this.callbacks.onFloatingText('TOUS LES ARTEFACTS (DEV) ! 🏅🔑', 'gold');
    this.emitHud();
  }

  private devEnsurePlaying(): void {
    if (
      this.state === 'menu' ||
      this.state === 'gameover' ||
      this.state === 'victory' ||
      this.state === 'shop'
    ) {
      this.sound.unlock();
      this.resetRun();
      this.state = 'playing';
      this.syncPlayerSpeciesForMode();
    }
  }

  public devTeleportBiome(biome: BiomeId): void {
    this.devEnsurePlaying();
    this.trappedWeb = null;
    this.webTimeLeft = 0;
    this.hasMovedThisRun = true;
    if (this.gameMode === 'story') {
      const zByBiome: Record<BiomeId, number> = {
        forest: -20,
        desert: -260,
        snow: -480,
        autumn_glade: -700,
        hell: DUNGEON_START_Z + 24,
      };
      this.z = zByBiome[biome];
      this.x = biome === 'hell' ? DUNGEON_CENTER_X : getStoryTrailX(this.z);
      this.yaw = 0;
      this.distance = Math.max(this.distance, -this.z);
      this.spiderX = this.x;
      this.spiderZ = this.z + 10;
    } else {
      this.x += 120;
      this.spiderX = this.x + Math.sin(this.yaw) * 10;
      this.spiderZ = this.z + Math.cos(this.yaw) * 10;
    }
    this.y = Math.max(PLAYER.BASE_Y, this.y);
    this.vy = 0;
    this.invulnTimer = 2.0;
    this.enterBiome(biome, BIOME_ORDER.indexOf(biome), true);
    if (this.gameMode === 'story' && biome === 'hell') {
      this.castleCutsceneDone = false;
      this.startCastleCutscene();
    }
    this.setState('playing');
  }

  public devTeleportToBoss(): void {
    if (this.gameMode !== 'story') {
      this.gameMode = 'story';
      this.sound.unlock();
      this.resetRun();
      this.state = 'playing';
    } else if (this.state !== 'playing' && this.state !== 'paused' && this.state !== 'trapped') {
      this.sound.unlock();
      this.resetRun();
      this.state = 'playing';
    }
    this.syncPlayerSpeciesForMode('playing');
    this.trappedWeb = null;
    this.webTimeLeft = 0;
    this.hasMovedThisRun = true;
    this.ensureStoryBoss();
    this.castleCutsceneDone = true;
    this.castleCutsceneTimer = 0;
    this.dungeon?.setEntryGateOpen(1);
    this.x = DUNGEON_CENTER_X;
    this.y = 2.2;
    this.z = DUNGEON_ARENA_Z + 19.5;
    this.yaw = 0;
    this.vy = 0;
    this.distance = Math.max(this.distance, -this.z);
    this.invulnTimer = 2.5;
    this.spiderX = DUNGEON_CENTER_X;
    this.spiderY = 0;
    this.spiderZ = DUNGEON_CORRIDOR_END_Z + 4;
    this.enterBiome('hell', 4, true);
    this.setState('playing');
    this.emitHud();
  }

  public devDefeatBoss(): void {
    if (!this.sanctuary) {
      if (this.gameMode !== 'story') this.gameMode = 'story';
      this.devTeleportToBoss();
    }
    if (this.sanctuary && !this.sanctuary.isDefeated) {
      const m = this.sanctuary.getMamaWorldPos();
      this.applyBossDamage(this.sanctuary.hp, m.x, m.y + 1.5, m.z);
    }
    this.emitHud();
  }

  public devTriggerPowerup(kind: 'immortality' | 'magnet' | 'speed'): void {
    if (kind === 'immortality') {
      const sk = getHatSkill(this.shop.getState().equippedPlayerHat);
      this.immortalityTimer =
        PLAYER.IMMORTALITY_DURATION * sk.powerupDurationMult + sk.immortalityBonusSec;
      this.sound.playImmortalityFlask();
      this.callbacks.onFloatingText('IMMORTALITÉ (DEV) ! ✨', 'gold');
      this.burst(this.x, this.y, this.z, 0xffe066, 20);
    } else if (kind === 'magnet') {
      this.magnetTimer =
        PLAYER.MAGNET_DURATION * getHatSkill(this.shop.getState().equippedPlayerHat).powerupDurationMult;
      this.sound.playPowerup();
      this.callbacks.onFloatingText('AIMANT (DEV) ! 🧲', 'purple');
      this.burst(this.x, this.y, this.z, 0xb185ff, 20);
    } else {
      this.speedBoostTimer =
        PLAYER.SPEED_BOOST_DURATION * getHatSkill(this.shop.getState().equippedPlayerHat).powerupDurationMult;
      this.sound.playSpeedFlask();
      this.callbacks.onFloatingText('VITESSE (DEV) ! ⚡', 'green');
      this.burst(this.x, this.y, this.z, 0x5ef2a5, 20);
    }
    this.emitHud();
  }

  public openShop(): void {
    if (
      this.state !== 'menu' &&
      this.state !== 'paused' &&
      this.state !== 'gameover' &&
      this.state !== 'victory'
    ) {
      return;
    }
    this.shopReturnState = this.state;
    this.input.resetHeld();
    // Run state (x/y/z, spider position, timers) is kept untouched so a paused run is never corrupted.
    this.fly.group.position.set(1.1, 2.0, 1.0);
    this.fly.group.rotation.set(0, Math.PI + 0.25, 0);
    this.spider.group.position.set(3.8, 0.2, -0.6);
    this.spider.group.rotation.set(0, Math.PI - 0.3, 0);
    this.setState('shop');
  }

  public closeShop(): void {
    if (this.state !== 'shop') return;
    this.fly.group.position.set(this.x, this.y, this.z);
    this.fly.group.rotation.set(0, this.yaw, 0);
    this.spider.group.position.set(this.spiderX, this.spiderY, this.spiderZ);
    this.spider.group.rotation.set(0, this.spiderYaw, 0);
    this.setState(this.shopReturnState);
  }

  public getShopState(): ShopState {
    return this.shop.getState();
  }

  public buyOrEquipHat(id: HatId, target: 'player' | 'chaser'): ShopActionResult {
    const res = this.shop.selectOrBuyHat(id, target);
    if (res.ok) {
      if (target === 'player') {
        this.fly.setHat(id);
        this.appliedHat = id;
      } else this.spider.setHat(id);
      if (res.bought) this.shopCelebrate(target);
    }
    this.emitHud();
    return res;
  }

  public buyOrEquipPlayerSpecies(id: PlayerSpeciesId): ShopActionResult {
    const res = this.shop.selectOrBuyPlayerSpecies(id);
    if (res.ok) {
      this.fly.setSpecies(id);
      this.fly.setHat(this.shop.getState().equippedPlayerHat);
      this.appliedSpecies = id;
      this.appliedHat = this.shop.getState().equippedPlayerHat;
      if (res.bought) this.shopCelebrate('player');
    }
    this.emitHud();
    return res;
  }

  public buyOrEquipChaserSpecies(id: ChaserSpeciesId): ShopActionResult {
    const res = this.shop.selectOrBuyChaserSpecies(id);
    if (res.ok) {
      this.spider.setSpecies(id);
      this.spider.setHat(this.shop.getState().equippedChaserHat);
      if (res.bought) this.shopCelebrate('chaser');
    }
    this.emitHud();
    return res;
  }

  private shopCelebrate(target: 'player' | 'chaser'): void {
    this.sound.playShopBuy();
    const g = target === 'player' ? this.fly.group : this.spider.group;
    this.burst(g.position.x, g.position.y + 1.0, g.position.z, 0xffd54a, 22);
  }

  public giveUpWeb(): void {
    if (this.state === 'trapped') {
      this.endRun('web');
    }
  }

  public destroy(): void {
    cancelAnimationFrame(this.raf);
    window.removeEventListener('resize', this.resize);
    this.input.destroy();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }

  private setState(s: GameState): void {
    this.state = s;
    if (s !== 'playing') {
      this.nearCageWall = false;
      this.canInsertAtWall = false;
    }
    this.syncPlayerSpeciesForMode(s);
    this.callbacks.onStateChange(s);
    this.emitHud();
  }

  private resetRun(): void {
    for (const p of this.particles) this.scene.remove(p.mesh);
    this.particles = [];
    this.input.resetHeld();

    this.x = 0;
    this.y = PLAYER.BASE_Y;
    this.z = 0;
    this.yaw = 0;
    this.vy = 0;
    this.currentSpeed = 0;
    this.bankAngle = 0;

    this.spiderX = 0;
    this.spiderY = 0;
    this.spiderZ = 7.5;
    this.spiderYaw = 0;

    this.trappedWeb = null;
    this.webEscapeCount = 0;
    this.webTimeLeft = 0;

    this.playTime = 0;
    this.dangerLevel = 1;
    this.dangerProgress = 0;
    this.biomeIndex = 0;
    this.currentBiome = 'forest';
    this.discoveredBiomes.clear();
    this.biomePulseTimer = 0;
    this.ambushTimer = 9;

    const forestTheme = BIOME_THEMES.forest;
    this.scene.background = new THREE.Color(forestTheme.sky);
    this.scene.fog = new THREE.FogExp2(forestTheme.fog, forestTheme.fogDensity);
    this.sunLight.color.setHex(forestTheme.sun);
    this.hemiLight.color.setHex(forestTheme.hemiTop);
    this.hemiLight.groundColor.setHex(forestTheme.hemiBottom);

    this.diveTimer = 0;
    this.stumbleTimer = 0;
    this.shieldTimer = 0;
    this.magnetTimer = 0;
    this.immortalityTimer = 0;
    this.immortalTrailTimer = 0;
    this.speedBoostTimer = 0;
    this.invulnTimer = 0;
    this.boostTrailTimer = 0;
    this.autoShieldTimer = 0;
    this.hasMovedThisRun = false;
    this.farmCombo = 0;
    this.farmStreak = 0;
    this.farmComboTimer = 0;
    for (const b of this.bossBolts) this.scene.remove(b.mesh);
    this.bossBolts = [];
    this.bossShootCooldown = 0;
    this.castleCutsceneTimer = 0;
    this.castleCutsceneDone = false;
    this.inArenaFlag = false;

    this.score = 0;
    this.runCurrency = 0;
    this.distance = 0;
    this.shake = 0;

    if (this.sanctuary) this.sanctuary.group.removeFromParent();
    this.sanctuary = null;
    if (this.dungeon) this.dungeon.group.removeFromParent();
    this.dungeon = null;
    this.hasKey = false;
    this.medallionsCollected = 0;
    this.keyInserted = false;
    this.medallionsInserted = 0;
    this.nextArtifactStep = 0;
    this.activeArtifact = null;
    this.storyArtifacts = [];
    this.emittedStoryBeats.clear();
    this.storyChapter = 1;
    this.endlessMode = false;
    this.nearCageWall = false;
    this.canInsertAtWall = false;

    this.world.reset(1, this.gameMode);
    if (this.gameMode === 'story') {
      this.dungeon = new LavaDungeon(DUNGEON_CENTER_X);
      this.scene.add(this.dungeon.group);
      this.sanctuary = new MamaSanctuary(DUNGEON_CENTER_X, DUNGEON_ARENA_Z, Math.PI);
      this.scene.add(this.sanctuary.group);
      STORY_ARTIFACT_Z.forEach((az, i) => {
        const kind = i < 3 ? 'artifact_medallion' : 'artifact_key';
        this.storyArtifacts.push(
          this.world.spawnArtifactAt(kind, getStoryTrailX(az), 2.6, az, i < 3 ? i : 0)
        );
      });
      this.refreshActiveArtifact();
    }

    const startSkill = getHatSkill(this.shop.getState().equippedPlayerHat);
    if (startSkill.autoShieldInterval > 0) {
      this.shieldTimer = PLAYER.SHIELD_DURATION * startSkill.powerupDurationMult;
    }
    this.fly.group.position.set(this.x, this.y, this.z);
    this.fly.group.rotation.set(0, this.yaw, 0);
    this.spider.group.position.set(this.spiderX, this.spiderY, this.spiderZ);
    this.spider.group.rotation.set(0, this.spiderYaw, 0);
    this.syncPlayerSpeciesForMode('menu');
    this.callbacks.onStateChange('menu');
  }

  private handleInput(a: InputAction): void {
    if (a.type === 'pause') {
      this.togglePause();
      return;
    }
    if (a.type === 'mute') {
      this.toggleMute();
      return;
    }
    if (this.state === 'menu') {
      if (a.type === 'jump') this.start();
      return;
    }
    if (this.state !== 'playing') return;

    if (a.type === 'jump') {
      this.diveTimer = 0;
      this.vy = Math.max(this.vy, 5.4);
      this.sound.playJump();
    } else if (a.type === 'dive') {
      this.diveTimer = 0.25;
      this.vy = Math.min(this.vy, -PLAYER.DESCEND_SPEED);
      this.sound.playDive();
    } else if (a.type === 'attack' && this.castleCutsceneTimer <= 0) {
      this.fireBossBolt();
    }
  }

  private startCastleCutscene(): void {
    this.castleCutsceneDone = true;
    this.castleCutsceneTimer = 3.2;
    this.currentSpeed = 0;
    this.vy = 0;
    this.invulnTimer = 4.0;
    this.yaw = 0;
    this.x = DUNGEON_CENTER_X;
    this.y = 3.2;
    this.z = DUNGEON_START_Z + 22;
    this.spiderX = DUNGEON_CENTER_X;
    this.spiderY = 0;
    this.spiderZ = DUNGEON_START_Z + 33;
    this.sound.playCastleFanfare();
    this.callbacks.onStoryBeat({
      id: 'castle_arrival',
      chapter: 'Arrivée au Château',
      speaker: '🏰 Château de la Reine Mygale',
      speakerIcon: '🏰',
      text: "Te voici devant l'imposant Château de la Reine Mygale ! La grande herse de fer s'ouvre… entre dans le Donjon !",
      tone: 'boss',
      durationMs: 4200,
    });
  }

  private fireBossBolt(): void {
    if (this.bossShootCooldown > 0) return;
    this.bossShootCooldown = 0.5;
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.26, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffe46b })
    );
    mesh.position.set(this.x, this.y, this.z);
    let dx = -Math.sin(this.yaw);
    let dy = 0;
    let dz = -Math.cos(this.yaw);
    if (this.sanctuary && !this.sanctuary.isDefeated && this.inArenaFlag) {
      const m = this.sanctuary.getMamaWorldPos();
      const tx = m.x - this.x;
      const ty = m.y + 1.8 - this.y;
      const tz = m.z - this.z;
      const len = Math.hypot(tx, ty, tz) || 1;
      dx = tx / len;
      dy = ty / len;
      dz = tz / len;
    }
    const speed = 44;
    this.scene.add(mesh);
    this.bossBolts.push({
      mesh,
      vx: dx * speed,
      vy: dy * speed,
      vz: dz * speed,
      life: 1.6,
    });
    this.sound.playBossShoot();
  }

  private applyBossDamage(
    amount: number,
    hx: number,
    hy: number,
    hz: number,
    label?: string
  ): void {
    const sanctuary = this.sanctuary;
    if (!sanctuary) return;
    const res = sanctuary.damageBoss(amount);
    if (res.dealt <= 0) return;
    this.score += amount * 10;
    this.burst(hx, hy, hz, 0xffe46b, 16);
    this.shake = Math.max(this.shake, 0.22);
    if (res.defeated) {
      this.sound.playBossDefeat();
      const m = sanctuary.getMamaWorldPos();
      for (let i = 0; i < 3; i++) {
        this.burst(
          m.x + (Math.random() - 0.5) * 5,
          m.y + 1 + Math.random() * 2.5,
          m.z + (Math.random() - 0.5) * 5,
          0xffe46b,
          20
        );
      }
      this.callbacks.onFloatingText('👑 REINE MYGALE VAINCUE ! LIBÈRE LES MOUCHES [E] !', 'gold');
      this.callbacks.onStoryBeat({
        id: 'boss_defeated',
        chapter: 'Boss Vaincu · La Vérité',
        speaker: '👑 Reine Maman Mygale',
        speakerIcon: '🕷️',
        text: "« Assez… je m’incline, courageuse Abeille ! Je comprends enfin que ce n’était qu’un malentendu… Insère la Clé et les 3 Médaillons [E] pour libérer tes copines mouches ! »",
        tone: 'reconcile',
        durationMs: 7500,
      });
    } else {
      this.sound.playBossHit();
      this.callbacks.onFloatingText(
        label ?? `-${res.dealt} PV REINE MYGALE (${res.hp}/${res.maxHp})`,
        'gold'
      );
    }
  }

  private loop = (now: number): void => {
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, this.lastTime === 0 ? 0.016 : (now - this.lastTime) / 1000);
    this.lastTime = now;
    this.elapsed += dt;
    this.update(dt);
    this.renderer.render(this.scene, this.camera);
  };

  private computeSupportY(obstacles: GameObstacle[]): number {
    let supportY = PLAYER.MIN_Y;
    for (const o of obstacles) {
      if (o.kind === 'stacked_trunks') {
        const sdx = this.x - o.x;
        const sdz = this.z - o.z;
        const sc = Math.cos(-o.rotY);
        const ss = Math.sin(-o.rotY);
        const slx = sdx * sc - sdz * ss;
        const slz = sdx * ss + sdz * sc;
        if (
          Math.abs(slx) < (o.width ?? 8.8) / 2 + 0.3 &&
          Math.abs(slz) < 1.85 &&
          this.y >= o.height - 0.35
        ) {
          supportY = Math.max(supportY, o.height + 0.5);
        }
        continue;
      }
      if (!isTrunkKind(o.kind)) continue;
      const dist = Math.hypot(this.x - o.x, this.z - o.z);
      if (dist > o.length / 2 + 1.5) continue;

      // Project player into trunk local frame
      const dx = this.x - o.x;
      const dz = this.z - o.z;
      const cosR = Math.cos(-o.rotY);
      const sinR = Math.sin(-o.rotY);
      const localX = dx * cosR - dz * sinR;
      const localZ = dx * sinR + dz * cosR;

      if (Math.abs(localX) < DIMENSIONS.TRUNK_RADIUS + 0.45) {
        if (Math.abs(localZ) < o.length / 2 + 0.4 && this.y >= DIMENSIONS.TRUNK_TOP_SURFACE - 0.35) {
          supportY = Math.max(supportY, DIMENSIONS.TRUNK_TOP_SURFACE + 0.6);
        }
      }
    }
    return supportY;
  }

  private updateSpiderAI(dt: number, isTrapped: boolean): void {
    const obstacles = this.world.getActiveObstacles();
    const trees = this.world.getActiveTrees();

    const toFlyX = this.x - this.spiderX;
    const toFlyZ = this.z - this.spiderZ;
    const distToFly = Math.hypot(toFlyX, toFlyZ);

    let dirX = distToFly > 0.01 ? toFlyX / distToFly : 0;
    let dirZ = distToFly > 0.01 ? toFlyZ / distToFly : -1;

    // Smooth steering avoidance around trees & solid obstacles so the spider never clips!
    let steerX = 0;
    let steerZ = 0;
    let targetY = 0;

    for (const t of trees) {
      const dx = this.spiderX - t.x;
      const dz = this.spiderZ - t.z;
      const d = Math.hypot(dx, dz);
      const avoidR = t.radius + 2.4;
      if (d < avoidR && d > 0.01) {
        const push = (avoidR - d) / avoidR;
        steerX += (dx / d) * push * 2.6;
        steerZ += (dz / d) * push * 2.6;
      }
    }

    for (const o of obstacles) {
      if (o.kind === 'spider_web' && isTrapped && o === this.trappedWeb) continue;
      const dx = this.spiderX - o.x;
      const dz = this.spiderZ - o.z;
      const d = Math.hypot(dx, dz);
      const avoidR = isHardKind(o.kind)
        ? Math.max(o.radius, (o.width ?? 4) * 0.55) + 1.6
        : o.radius + (isTrunkKind(o.kind) ? 2.2 : 1.7);
      if (d < avoidR && d > 0.01) {
        if (isTrunkKind(o.kind) && d < o.radius + 0.9 && this.y > 1.8) {
          targetY = Math.max(targetY, DIMENSIONS.TRUNK_TOP_SURFACE + 0.08);
        } else {
          const push = (avoidR - d) / avoidR;
          steerX += (dx / d) * push * 2.8;
          steerZ += (dz / d) * push * 2.8;
        }
      }
    }

    dirX += steerX;
    dirZ += steerZ;
    const mag = Math.hypot(dirX, dirZ) || 1;
    dirX /= mag;
    dirZ /= mag;

    let moveSpeed =
      SPEED.SPIDER_BASE +
      (this.dangerLevel - 1) * SPEED.SPIDER_LEVEL_BONUS +
      Math.min(10, this.playTime * 0.16);
    if (isTrapped) {
      moveSpeed = Math.min(moveSpeed * 0.35, Math.max(1.2, (distToFly - 1.8) / Math.max(0.5, this.webTimeLeft)));
    } else if (this.stumbleTimer > 0) {
      moveSpeed *= 1.24;
    } else if (this.speedBoostTimer > 0) {
      moveSpeed *= 0.85;
    }

    // Keep spider within chase range during menu/playing
    if (distToFly > 36) {
      moveSpeed = Math.max(moveSpeed, this.currentSpeed + 6);
    }

    if (distToFly > (isTrapped ? 1.8 : 0.4)) {
      this.spiderX += dirX * moveSpeed * dt;
      this.spiderZ += dirZ * moveSpeed * dt;
    }

    // Hard anti-clipping safety pass against EVERY nearby tree & obstacle
    for (const t of trees) {
      const dx = this.spiderX - t.x;
      const dz = this.spiderZ - t.z;
      const d = Math.hypot(dx, dz);
      const minDist = t.radius + 1.25;
      if (d < minDist && d > 0.001) {
        this.spiderX = t.x + (dx / d) * minDist;
        this.spiderZ = t.z + (dz / d) * minDist;
      }
    }

    for (const o of obstacles) {
      if (o.kind === 'spider_web' && isTrapped && o === this.trappedWeb) continue;
      const dx = this.spiderX - o.x;
      const dz = this.spiderZ - o.z;
      const d = Math.hypot(dx, dz);
      const minDist = isHardKind(o.kind) ? o.radius + 1.0 : o.radius + 0.95;
      if (d < minDist && d > 0.001) {
        if (isTrunkKind(o.kind) && this.spiderY > 0.9) {
          targetY = Math.max(targetY, DIMENSIONS.TRUNK_TOP_SURFACE + 0.05);
        } else {
          this.spiderX = o.x + (dx / d) * minDist;
          this.spiderZ = o.z + (dz / d) * minDist;
        }
      }
    }

    this.spiderY = THREE.MathUtils.lerp(this.spiderY, targetY, Math.min(1, dt * 8));
    this.spiderYaw = Math.atan2(-dirX, -dirZ);

    this.spider.update(
      dt,
      moveSpeed,
      this.spiderX,
      this.spiderY,
      this.spiderZ,
      this.spiderYaw,
      isTrapped || this.stumbleTimer > 0 || this.state === 'gameover'
    );
  }

  private update(dt: number): void {
    const active = this.state === 'playing';
    const trapped = this.state === 'trapped';

    // Update particles even when trapped
    if (this.state !== 'paused') {
      this.particles = this.particles.filter((p) => {
        p.life -= dt;
        p.mesh.position.addScaledVector(p.velocity, dt);
        p.velocity.y -= 4.5 * dt;
        if (p.life <= 0) {
          this.scene.remove(p.mesh);
          return false;
        }
        return true;
      });
    }

    // Move shadow-casting sunlight with the fly so shadows remain crisp everywhere in the open world!
    this.sunLight.position.set(this.x - 18, 34, this.z + 18);
    this.sunLight.target.position.set(this.x, 0, this.z);
    this.sunLight.target.updateMatrixWorld();

    if (this.state === 'shop') {
      this.world.update(dt, this.x, this.z, 1);
      const bob = Math.sin(this.elapsed * 2.2) * 0.14;
      this.fly.group.position.set(1.1, 2.0 + bob, 1.0);
      this.fly.group.rotation.y = Math.PI + 0.25 + Math.sin(this.elapsed * 0.8) * 0.3;
      this.fly.update(dt, {
        bankAngle: Math.sin(this.elapsed * 1.3) * 0.08,
        vy: 0,
        isDiving: false,
        diveProgress: 0,
        hasShield: false,
        hasMagnet: false,
        hasSpeedBoost: false,
        isTrapped: false,
        stumbleFlash: false,
        invulnFlash: false,
        hasImmortality: false,
      });
      const hop = Math.abs(Math.sin(this.elapsed * 2.6)) * 0.18;
      this.spider.update(dt, 3, 3.8, 0.2 + hop, -0.6, Math.PI - 0.3 + Math.sin(this.elapsed * 0.7) * 0.2, false);
      this.setCamera(dt);
      return;
    }

    if (this.state === 'menu') {
      this.world.update(dt, this.x, this.z, 1);
      this.fly.group.position.set(this.x, this.y, this.z);
      this.fly.group.rotation.y = this.yaw;
      this.fly.update(dt, {
        bankAngle: 0,
        vy: 0,
        isDiving: false,
        diveProgress: 0,
        hasShield: false,
        hasMagnet: false,
        hasSpeedBoost: false,
        isTrapped: false,
        stumbleFlash: false,
        invulnFlash: false,
        hasImmortality: false,
      });
      this.spider.update(dt, 6, 0, 0, 5.2, 0, false);
      this.setCamera(dt);
      return;
    }

    if (trapped) {
      this.webTimeLeft = Math.max(0, this.webTimeLeft - dt);
      this.world.update(dt, this.x, this.z, this.dangerLevel);
      this.fly.update(dt, {
        bankAngle: 0,
        vy: 0,
        isDiving: false,
        diveProgress: 0,
        hasShield: false,
        hasMagnet: this.magnetTimer > 0,
        hasSpeedBoost: false,
        isTrapped: true,
        stumbleFlash: true,
        invulnFlash: false,
        hasImmortality: this.immortalityTimer > 0,
      });
      this.updateSpiderAI(dt, true);
      this.setCamera(dt);
      this.sound.setRunningState(false, 0, false);
      if (this.webTimeLeft <= 0) {
        this.endRun('web');
      } else {
        this.emitHud();
      }
      return;
    }

    if (this.state === 'victory') {
      this.world.update(dt, this.x, this.z, 1);
      this.fly.update(dt, {
        bankAngle: Math.sin(this.elapsed * 1.5) * 0.12,
        vy: 0,
        isDiving: false,
        diveProgress: 0,
        hasShield: false,
        hasMagnet: false,
        hasSpeedBoost: false,
        isTrapped: false,
        stumbleFlash: false,
        invulnFlash: false,
        hasImmortality: false,
      });
      if (this.sanctuary) {
        this.sanctuary.update(dt);
        this.victoryTimer -= dt;
        if (this.victoryTimer <= 0) {
          this.victoryTimer = 0.18;
          const m = this.sanctuary.getMamaWorldPos();
          const a = Math.random() * Math.PI * 2;
          this.burst(
            m.x + Math.cos(a) * 3.5,
            m.y + Math.random() * 2,
            m.z + Math.sin(a) * 3.5,
            Math.random() < 0.5 ? 0xffd54a : 0x8beeff,
            3
          );
        }
      }
      this.setCamera(dt);
      return;
    }

    if (!active) {
      if (this.state === 'gameover') {
        this.world.update(dt, this.x, this.z, this.dangerLevel);
        this.setCamera(dt);
      }
      return;
    }

    // --- Active 3D Open-World Gameplay ---
    if (this.castleCutsceneTimer > 0) {
      this.castleCutsceneTimer = Math.max(0, this.castleCutsceneTimer - dt);
      const prog = 1 - this.castleCutsceneTimer / 3.2;
      this.dungeon?.update(dt);
      this.dungeon?.setEntryGateOpen(THREE.MathUtils.clamp((prog - 0.12) / 0.75, 0, 1));
      this.world.update(dt, this.x, this.z, this.dangerLevel);
      this.y = 3.2 + Math.sin(this.elapsed * 3) * 0.12;
      this.fly.group.position.set(this.x, this.y, this.z);
      this.fly.group.rotation.y = 0;
      this.fly.update(dt, {
        bankAngle: 0,
        vy: 0,
        isDiving: false,
        diveProgress: 0,
        hasShield: this.shieldTimer > 0,
        hasMagnet: this.magnetTimer > 0,
        hasSpeedBoost: false,
        isTrapped: false,
        stumbleFlash: false,
        invulnFlash: false,
        hasImmortality: this.immortalityTimer > 0,
      });
      this.spider.update(dt, 0, DUNGEON_CENTER_X, 0, DUNGEON_START_Z + 33, 0, false);
      if (this.castleCutsceneTimer <= 0) {
        this.dungeon?.setEntryGateOpen(1);
        this.burst(DUNGEON_CENTER_X, 4.5, DUNGEON_START_Z + 1.4, 0xff8c2b, 26);
      }
      this.setCamera(dt);
      this.emitHud();
      return;
    }

    const hatSkill = getHatSkill(this.shop.getState().equippedPlayerHat);
    const durMult = hatSkill.powerupDurationMult;
    this.playTime += dt;
    if (!this.hasMovedThisRun && this.playTime >= 3.5) this.hasMovedThisRun = true;
    const newLevel = 1 + Math.floor(this.playTime / 25);
    this.dangerProgress = (this.playTime % 25) / 25;
    if (newLevel > this.dangerLevel) {
      this.dangerLevel = newLevel;
      this.sound.playLevelUp();
      this.callbacks.onFloatingText(
        `NIVEAU ${this.dangerLevel} — PLUS DE PIÈGES !`,
        'warn'
      );
    }

    const wasInsideDungeon = this.dungeon !== null && this.z <= DUNGEON_START_Z;
    if (this.dangerLevel >= 2) {
      this.ambushTimer -= dt;
      if (this.ambushTimer <= 0) {
        this.ambushTimer = Math.max(4.5, 12 - this.dangerLevel * 1.4);
        if (!wasInsideDungeon) {
          this.world.spawnAmbushTrapAhead(this.x, this.y, this.z, this.yaw, this.dangerLevel);
        }
      }
    }

    this.diveTimer = Math.max(0, this.diveTimer - dt);
    this.stumbleTimer = Math.max(0, this.stumbleTimer - dt);
    this.shieldTimer = Math.max(0, this.shieldTimer - dt);
    this.magnetTimer = Math.max(0, this.magnetTimer - dt);
    this.immortalityTimer = Math.max(0, this.immortalityTimer - dt);
    this.speedBoostTimer = Math.max(0, this.speedBoostTimer - dt);
    this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    this.bossShootCooldown = Math.max(0, this.bossShootCooldown - dt);

    if (this.farmComboTimer > 0) {
      this.farmComboTimer -= dt;
      if (this.farmComboTimer <= 0) {
        this.farmComboTimer = 0;
        this.farmCombo = 0;
        this.farmStreak = 0;
      }
    }

    // Halo: auto-regenerate shield
    if (hatSkill.autoShieldInterval > 0) {
      if (this.shieldTimer <= 0) {
        this.autoShieldTimer += dt;
        if (this.autoShieldTimer >= hatSkill.autoShieldInterval) {
          this.autoShieldTimer = 0;
          this.shieldTimer = PLAYER.SHIELD_DURATION * durMult;
          this.sound.playPowerup();
          this.callbacks.onFloatingText('AURÉOLE : BOUCLIER RÉGÉNÉRÉ ! ✨', 'green');
          this.burst(this.x, this.y, this.z, 0xfff3a1, 14);
        }
      } else {
        this.autoShieldTimer = 0;
      }
    }

    const held = this.input.getHeld();

    // 360° Steering via Keyboard OR Mouse
    let turnInput = 0;
    if (held.turnLeft || held.turnRight) {
      turnInput = (held.turnLeft ? 1 : 0) - (held.turnRight ? 1 : 0);
      this.yaw += turnInput * PLAYER.TURN_SPEED * dt;
    } else if (held.controlMode === 'mouse') {
      turnInput = -held.mouseTurnRate;
      this.yaw += turnInput * PLAYER.MOUSE_TURN_SPEED * dt;
    }

    this.bankAngle = THREE.MathUtils.lerp(
      this.bankAngle,
      THREE.MathUtils.clamp(-turnInput * 0.5, -0.55, 0.55),
      Math.min(1, dt * 10)
    );

    // Manual movement: forward key required to advance
    const baseCruise = Math.min(
      SPEED.MAX_CRUISE,
      SPEED.CRUISE + this.playTime * SPEED.CONTINUOUS_ACCEL + (this.dangerLevel - 1) * SPEED.LEVEL_BONUS
    );
    let targetSpeed = 0;
    if (held.forward) {
      this.hasMovedThisRun = true;
      targetSpeed =
        baseCruise *
        hatSkill.speedMultiplier *
        (this.speedBoostTimer > 0 ? SPEED.BOOST_MULTIPLIER : 1);
    } else if (held.backward) {
      targetSpeed = -7.5;
    }
    this.currentSpeed = THREE.MathUtils.lerp(this.currentSpeed, targetSpeed, Math.min(1, dt * 8));

    const fwdX = -Math.sin(this.yaw);
    const fwdZ = -Math.cos(this.yaw);
    this.x += fwdX * this.currentSpeed * dt;
    this.z += fwdZ * this.currentSpeed * dt;

    const scoreMult = this.speedBoostTimer > 0 ? 2 : 1;
    const forwardDist = Math.max(0, this.currentSpeed) * dt;
    this.distance += forwardDist;
    this.score += forwardDist * 0.45 * scoreMult;

    // Enclosed Lava Dungeon (story mode)
    let insideDungeon = false;
    let inArena = false;
    if (this.gameMode === 'story' && this.dungeon && !this.castleCutsceneDone && this.z <= DUNGEON_START_Z + 26) {
      this.startCastleCutscene();
      this.setCamera(dt);
      this.emitHud();
      return;
    }
    if (this.dungeon) {
      this.dungeon.update(dt);
      const clamp = this.dungeon.clampPlayer(this.x, this.y, this.z);
      this.x = clamp.x;
      this.y = clamp.y;
      this.z = clamp.z;
      insideDungeon = clamp.insideDungeon;
      inArena = clamp.inArena;

      if (this.invulnTimer <= 0) {
        for (const h of this.dungeon.getHazards()) {
          if (!h.active) continue;
          if (
            this.x >= h.minX - 0.5 &&
            this.x <= h.maxX + 0.5 &&
            this.y >= h.minY - 0.5 &&
            this.y <= h.maxY + 0.5 &&
            this.z >= h.minZ - 0.5 &&
            this.z <= h.maxZ + 0.5
          ) {
            if (this.immortalityTimer > 0) {
              this.burst(this.x, this.y, this.z, 0xffe86b, 4);
              continue;
            }
            if (this.shieldTimer > 0) {
              this.shieldTimer = 0;
              this.invulnTimer = 2.0;
              this.z = h.maxZ + 1.2;
              this.sound.playShieldBreak();
              this.callbacks.onFloatingText('BOUCLIER BRISÉ !', 'warn');
              this.burst(this.x, this.y, this.z, 0xffd66b, 16);
              this.shake = 0.35;
            } else {
              this.endRun('fire');
              return;
            }
            break;
          }
        }
      }
    }
    this.inArenaFlag = inArena;
    void insideDungeon;

    // Biome progression
    if (this.gameMode === 'story') {
      const storyBiome = getStoryBiomeAtZ(this.z);
      if (storyBiome !== this.currentBiome) {
        this.enterBiome(storyBiome, BIOME_ORDER.indexOf(storyBiome), false);
      }
      this.updateStoryChapter();
    } else {
      const nextBiomeIdx = Math.floor(this.distance / WORLD.BIOME_DISTANCE) % BIOME_ORDER.length;
      if (nextBiomeIdx !== this.biomeIndex) {
        this.enterBiome(BIOME_ORDER[nextBiomeIdx], nextBiomeIdx, false);
      }
    }

    // Smoothly transition sky, fog & sunlight colors to current biome
    const theme = BIOME_THEMES[this.currentBiome];
    const blend = Math.min(1, dt * 1.4);
    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.lerp(new THREE.Color(theme.sky), blend);
    }
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.lerp(new THREE.Color(theme.fog), blend);
      this.scene.fog.density = THREE.MathUtils.lerp(this.scene.fog.density, theme.fogDensity, blend);
    }
    this.sunLight.color.lerp(new THREE.Color(theme.sun), blend);
    this.hemiLight.color.lerp(new THREE.Color(theme.hemiTop), blend);
    this.hemiLight.groundColor.lerp(new THREE.Color(theme.hemiBottom), blend);

    // Stream open world chunks around the fly (+ ground eruptor callbacks)
    this.world.update(dt, this.x, this.z, this.dangerLevel, (ex, ez, b) => {
      this.sound.playGroundErupt();
      this.shake = Math.max(this.shake, 0.16);
      const color =
        b === 'desert'
          ? 0xf2c879
          : b === 'hell'
          ? 0xff551a
          : b === 'autumn_glade'
          ? 0xd966ff
          : 0x7c5c3e;
      this.burst(ex, 0.4, ez, color, 14);
    }, () => this.sound.playBirdScreech());
    const obstacles = this.world.getActiveObstacles();
    const collectibles = this.world.getActiveCollectibles();
    const trees = this.world.getActiveTrees();

    // Free vertical 3D flight (ascend + descend freely!)
    const supportY = this.computeSupportY(obstacles);
    const isAscending = held.ascend || held.mouseAscend;
    const isDescending = held.descend || held.mouseDescend;

    if (isDescending) {
      this.vy = THREE.MathUtils.lerp(this.vy, -PLAYER.DESCEND_SPEED, Math.min(1, dt * 10));
    } else if (isAscending) {
      this.diveTimer = 0;
      this.vy = THREE.MathUtils.lerp(this.vy, PLAYER.ASCEND_SPEED, Math.min(1, dt * 9));
    } else {
      this.vy -= PLAYER.GRAVITY * dt;
      this.vy = Math.max(this.vy, -2.6);
      this.vy *= Math.max(0, 1 - dt * 2.5);
    }

    this.y += this.vy * dt;
    if (this.y > PLAYER.MAX_Y) {
      this.y = PLAYER.MAX_Y;
      this.vy = Math.min(0, this.vy);
    }
    if (this.y < supportY) {
      this.y = supportY;
      this.vy = 0;
    }

    // Update fly transform & animation
    this.fly.group.position.set(this.x, this.y, this.z);
    this.fly.group.rotation.y = this.yaw;
    this.fly.update(dt, {
      bankAngle: this.bankAngle,
      vy: this.vy,
      isDiving: isDescending || this.diveTimer > 0,
      diveProgress: 0.25,
      hasShield: this.shieldTimer > 0,
      hasMagnet: this.magnetTimer > 0,
      hasSpeedBoost: this.speedBoostTimer > 0,
      isTrapped: false,
      stumbleFlash: this.stumbleTimer > 0,
      invulnFlash: this.invulnTimer > 0,
      hasImmortality: this.immortalityTimer > 0,
    });

    // Tree collisions (gentle bounce/slide + brief stumble)
    for (const t of trees) {
      const dx = this.x - t.x;
      const dz = this.z - t.z;
      const d = Math.hypot(dx, dz);
      const minDist = t.radius + 0.65;
      if (d < minDist && this.y < t.height && d > 0.001) {
        this.x = t.x + (dx / d) * minDist;
        this.z = t.z + (dz / d) * minDist;
        if (this.invulnTimer <= 0 && this.stumbleTimer <= 0) {
          this.stumbleTimer = PLAYER.STUMBLE_RECOVERY_TIME;
          this.shake = 0.25;
          this.sound.playStumble();
          this.callbacks.onFloatingText('ARBRE HEURTÉ !', 'warn');
        }
      }
    }

    // Obstacle & Trap collisions
    for (const o of obstacles) {
      const dx = this.x - o.x;
      const dz = this.z - o.z;
      const dist = Math.hypot(dx, dz);

      if (o.kind === 'predator_bird') {
        const dy = Math.abs(this.y - o.centerY);
        if (dist < 1.55 && dy < 1.15) {
          if (this.immortalityTimer > 0) this.smashObstacleImmortal(o);
          else this.hit(o, 'bird');
          break;
        } else if (dist < 3.6 && dy < 2.2 && !o.nearMissAwarded) {
          o.nearMissAwarded = true;
          this.awardNearMiss('ESQUIVE AÉRIENNE !');
        }
        continue;
      }

      if (o.kind === 'spider_web') {
        if (dist < o.radius && Math.abs(this.y - o.centerY) < 1.75) {
          if (this.immortalityTimer > 0) {
            this.smashObstacleImmortal(o);
            break;
          }
          if (this.invulnTimer > 0) continue;
          if (this.shieldTimer > 0) {
            this.breakShield(o, 'BOUCLIER COUPE LA TOILE !');
          } else {
            this.enterWebTrap(o);
          }
          break;
        } else if (dist < o.radius + 2.1 && Math.abs(this.y - o.centerY) < 2.2) {
          this.nearMiss(o);
        }
      } else if (o.kind === 'bramble_trap') {
        if (dist < o.radius && this.y < o.height) {
          if (this.immortalityTimer > 0) {
            this.smashObstacleImmortal(o);
            break;
          }
          if (hatSkill.immuneNatureTraps) {
            this.mushroomSmash(o);
            break;
          }
          this.hit(o, 'bramble');
          break;
        }
      } else if (o.kind === 'spore_trap') {
        if (dist < o.radius && this.y < o.height && this.y > 0.3) {
          if (this.immortalityTimer > 0) {
            this.smashObstacleImmortal(o);
            break;
          }
          if (hatSkill.immuneNatureTraps) {
            this.mushroomSmash(o);
            break;
          }
          this.hit(o, 'spore');
          break;
        }
      } else if (isTrunkKind(o.kind)) {
        if (dist > o.length / 2 + 1.5) continue;
        const cosR = Math.cos(-o.rotY);
        const sinR = Math.sin(-o.rotY);
        const lx = dx * cosR - dz * sinR;
        const lz = dx * sinR + dz * cosR;
        if (
          Math.abs(lx) < DIMENSIONS.TRUNK_RADIUS + 0.45 &&
          Math.abs(lz) < o.length / 2 + 0.4 &&
          this.y < DIMENSIONS.TRUNK_TOP_SURFACE - 0.25
        ) {
          if (this.immortalityTimer > 0) {
            this.smashObstacleImmortal(o);
            break;
          }
          if (o.kind === 'moving_trunk') {
            this.hit(o, 'moving_trunk');
            break;
          }
          if (this.invulnTimer > 0) continue;
          if (this.shieldTimer > 0) {
            this.breakShield(o);
            break;
          }
          // Slide cleanly off trunk side
          const sign = lx >= 0 ? 1 : -1;
          const pushX = sign * (DIMENSIONS.TRUNK_RADIUS + 0.65);
          this.x = o.x + (pushX * Math.cos(o.rotY) + lz * Math.sin(o.rotY));
          this.z = o.z + (-pushX * Math.sin(o.rotY) + lz * Math.cos(o.rotY));
          if (this.stumbleTimer > 0) {
            this.endRun('tarantula');
          } else {
            this.stumbleTimer = PLAYER.STUMBLE_RECOVERY_TIME;
            this.shake = 0.24;
            this.sound.playStumble();
            this.callbacks.onFloatingText('TRONC HEURTÉ !', 'warn');
          }
          break;
        }
      } else if (o.kind === 'deer_static' || o.kind === 'deer_crossing') {
        if (dist < 1.15 && this.y < DIMENSIONS.DEER_HEIGHT) {
          if (this.immortalityTimer > 0) {
            this.smashObstacleImmortal(o);
            break;
          }
          this.hit(o, 'deer');
          break;
        } else if (dist < 3.2) {
          this.nearMiss(o);
        }
      } else if (o.kind === 'desert_cactus') {
        if (dist < o.radius && this.y < o.height) {
          if (this.immortalityTimer > 0) {
            this.smashObstacleImmortal(o);
            break;
          }
          this.hit(o, 'cactus');
          break;
        } else if (dist < 3.4) {
          this.nearMiss(o);
        }
      } else if (o.kind === 'snow_crystal') {
        if (dist < o.radius && this.y < o.height) {
          if (this.immortalityTimer > 0) this.smashObstacleImmortal(o);
          else this.hit(o, 'ice');
          break;
        } else if (dist < 3.4) {
          this.nearMiss(o);
        }
      } else if (o.kind === 'hell_lava_pillar') {
        if (dist < o.radius && this.y < o.height) {
          if (this.immortalityTimer > 0) this.smashObstacleImmortal(o);
          else this.hit(o, 'fire');
          break;
        } else if (dist < 3.4) {
          this.nearMiss(o);
        }
      } else if (o.kind === 'ground_eruptor') {
        const prog = o.eruptProgress ?? 0;
        if (prog > 0.25 && dist < o.radius && this.y < o.height * prog) {
          if (this.immortalityTimer > 0) {
            this.smashObstacleImmortal(o);
            break;
          }
          this.hit(o, 'eruptor');
          break;
        } else if (prog > 0.35 && dist < 3.3) {
          this.nearMiss(o);
        }
      } else if (isHardKind(o.kind)) {
        if (dist > Math.max(o.radius, (o.width ?? 8.8) / 2) + 8) continue;
        const cosR = Math.cos(-o.rotY);
        const sinR = Math.sin(-o.rotY);
        const lx = dx * cosR - dz * sinR;
        const lz = dx * sinR + dz * cosR;
        let blocked = false;
        if (o.kind === 'stacked_trunks') {
          blocked =
            Math.abs(lx) < (o.width ?? 8.8) / 2 + 0.3 && Math.abs(lz) < 1.85 && this.y < o.height;
        } else if (o.kind === 'desert_ruins') {
          blocked =
            ((Math.abs(lx - 3.0) < 1.05 || Math.abs(lx + 3.0) < 1.05) &&
              Math.abs(lz) < 1.1 &&
              this.y < 4.7) ||
            (Math.abs(lx) < 4.1 && Math.abs(lz) < 1.1 && this.y >= 4.4 && this.y < 5.7);
        } else if (o.kind === 'snow_ice_arch') {
          blocked =
            ((Math.abs(lx - 3.2) < 1.0 || Math.abs(lx + 3.2) < 1.0) &&
              Math.abs(lz) < 1.05 &&
              this.y < 4.9) ||
            (Math.abs(lx) < 4.2 && Math.abs(lz) < 1.05 && this.y >= 4.2 && this.y < 5.8);
        } else if (o.kind === 'hell_fire_arch') {
          blocked =
            ((Math.abs(lx - 3.2) < 1.05 || Math.abs(lx + 3.2) < 1.05) &&
              Math.abs(lz) < 1.1 &&
              this.y < 5.2) ||
            (Math.abs(lx) < 4.3 && Math.abs(lz) < 1.1 && this.y >= 4.5 && this.y < 6.0);
        } else if (o.kind === 'thorn_gate') {
          if (Math.abs(lx) < (o.width ?? 8.6) / 2 + 0.25 && Math.abs(lz) < 1.05 && this.y < o.height) {
            const gapY = o.gateGapY ?? 2.7;
            const gapR = o.gateGapRadius ?? 1.45;
            if (Math.hypot(lx, this.y - gapY) < gapR) {
              if (!o.bonusAwarded) {
                o.bonusAwarded = true;
                this.score += 120;
                this.sound.playPerfectPass();
                this.callbacks.onFloatingText('PASSAGE PARFAIT ! +120', 'gold');
                this.awardTreasure(hatSkill.nearMissCurrency);
              }
            } else {
              blocked = true;
            }
          }
        } else {
          const angle = o.swingPivot ? o.swingPivot.rotation.z : 0;
          const arm = o.swingArmLength ?? 4.6;
          const pivY = o.swingPivotY ?? 7.0;
          const logLX = Math.sin(angle) * arm;
          const logY = pivY - Math.cos(angle) * arm;
          blocked =
            ((Math.abs(lx - 4.2) < 0.75 || Math.abs(lx + 4.2) < 0.75) &&
              Math.abs(lz) < 0.75 &&
              this.y < 7.2) ||
            (Math.abs(lx - logLX) < 1.3 && Math.abs(lz) < 1.4 && Math.abs(this.y - logY) < 1.25);
        }
        if (blocked) {
          if (this.immortalityTimer > 0) this.smashObstacleImmortal(o);
          else this.hit(o, o.kind === 'hell_fire_arch' ? 'fire' : 'hard_obstacle');
          break;
        }
      }
    }

    // Floating quest artifact spin
    if (this.activeArtifact) this.activeArtifact.mesh.rotation.y += dt * 2.0;

    // Collectibles & Magnet pull
    for (const c of collectibles) {
      const dist = Math.hypot(this.x - c.mesh.position.x, this.z - c.mesh.position.z);
      const magnetRadius = Math.max(
        this.magnetTimer > 0 ? PLAYER.MAGNET_RADIUS : 0,
        hatSkill.passiveMagnetRadius
      );
      if (magnetRadius > 0 && isCurrencyKind(c.kind) && dist < magnetRadius) {
        c.mesh.position.x = THREE.MathUtils.damp(c.mesh.position.x, this.x, 10, dt);
        c.mesh.position.z = THREE.MathUtils.damp(c.mesh.position.z, this.z, 10, dt);
        c.mesh.position.y = THREE.MathUtils.damp(c.mesh.position.y, this.y, 10, dt);
      }
      if (
        Math.hypot(this.x - c.mesh.position.x, this.z - c.mesh.position.z) < 1.45 &&
        Math.abs(this.y - c.mesh.position.y) < 1.55
      ) {
        this.collect(c);
      }
    }

    // Update player pollen stinger bolts against Queen Boss
    if (this.bossBolts.length > 0) {
      const mamaPos =
        this.sanctuary && !this.sanctuary.isDefeated ? this.sanctuary.getMamaWorldPos() : null;
      this.bossBolts = this.bossBolts.filter((b) => {
        b.life -= dt;
        b.mesh.position.x += b.vx * dt;
        b.mesh.position.y += b.vy * dt;
        b.mesh.position.z += b.vz * dt;
        if (
          mamaPos &&
          Math.hypot(
            b.mesh.position.x - mamaPos.x,
            b.mesh.position.y - (mamaPos.y + 1.8),
            b.mesh.position.z - mamaPos.z
          ) < 3.2
        ) {
          this.applyBossDamage(10, b.mesh.position.x, b.mesh.position.y, b.mesh.position.z);
          this.scene.remove(b.mesh);
          return false;
        }
        if (b.life <= 0) {
          this.scene.remove(b.mesh);
          return false;
        }
        return true;
      });
    }

    // Mama Tarantula sanctuary & cage interaction
    if (this.sanctuary) {
      this.sanctuary.update(dt);
      if (!this.sanctuary.isOpened) {
        if (
          !this.sanctuary.isDefeated &&
          this.sanctuary.checkAttackCrystalPickup(this.x, this.y, this.z)
        ) {
          this.applyBossDamage(20, this.x, this.y, this.z, 'RAYON DE POLLEN ! -20 PV ✨');
        }
        const mama = this.sanctuary.getMamaWorldPos();
        const mDist = Math.hypot(this.x - mama.x, this.z - mama.z);
        if (!this.sanctuary.isDefeated && mDist < 2.6 && this.y < 3.6 && this.invulnTimer <= 0) {
          const nx = mDist > 0.01 ? (this.x - mama.x) / mDist : Math.sin(this.yaw);
          const nz = mDist > 0.01 ? (this.z - mama.z) / mDist : Math.cos(this.yaw);
          if (this.immortalityTimer > 0) {
            this.x = mama.x + nx * 5;
            this.z = mama.z + nz * 5;
            this.sound.playImmortalSmash();
            this.burst(this.x, this.y, this.z, 0xffe86b, 18);
          } else if (this.shieldTimer > 0) {
            this.shieldTimer = 0;
            this.invulnTimer = PLAYER.INVULN_AFTER_ESCAPE;
            this.x = mama.x + nx * 9;
            this.z = mama.z + nz * 9;
            this.sound.playShieldBreak();
            this.callbacks.onFloatingText('BOUCLIER REPOUSSE LA MAMAN MYGALE !', 'warn');
            this.burst(this.x, this.y, this.z, 0x5ef2a5, 16);
          } else {
            this.endRun('mama_spider');
            return;
          }
        }
        // Check Queen Boss Magma-Silk Orb attacks!
        for (const orb of this.sanctuary.getBossHazards()) {
          if (
            Math.hypot(this.x - orb.x, this.z - orb.z) < orb.radius + 0.55 &&
            Math.abs(this.y - orb.y) < 1.15 &&
            this.invulnTimer <= 0
          ) {
            if (this.immortalityTimer > 0) {
              this.sound.playImmortalSmash();
              this.burst(orb.x, orb.y, orb.z, 0xffe86b, 12);
            } else if (this.shieldTimer > 0) {
              this.shieldTimer = 0;
              this.invulnTimer = PLAYER.INVULN_AFTER_ESCAPE;
              this.sound.playShieldBreak();
              this.callbacks.onFloatingText('BOUCLIER BLOQUE LA BOULE DE FEU !', 'warn');
              this.burst(this.x, this.y, this.z, 0x5ef2a5, 16);
            } else {
              this.endRun('mama_spider');
              return;
            }
          }
        }
        const wall = this.sanctuary.getWallWorldPos();
        const wallDist = Math.hypot(this.x - wall.x, this.z - wall.z);
        this.nearCageWall = wallDist < QUEST.WALL_INTERACT_RADIUS && this.y < 5.5;
        const hasUninserted =
          (this.hasKey && !this.keyInserted) || this.medallionsInserted < this.medallionsCollected;
        this.canInsertAtWall = this.nearCageWall && this.sanctuary.isDefeated && hasUninserted;
        if (wallDist < 4.5 && this.canInsertAtWall) {
          this.insertArtifactsAtCage();
          if (this.state !== 'playing') return;
        }
      }
    }

    // Update pursuing 3D Baby Tarantula
    const holdSpider = inArena || !this.hasMovedThisRun;
    if (inArena) {
      const k = Math.min(1, dt * 2.5);
      this.spiderX = THREE.MathUtils.lerp(this.spiderX, DUNGEON_CENTER_X, k);
      this.spiderZ = THREE.MathUtils.lerp(this.spiderZ, DUNGEON_CORRIDOR_END_Z + 4, k);
      this.spiderY = THREE.MathUtils.lerp(this.spiderY, 0, k);
      this.spiderYaw = 0;
      this.spider.update(dt, 0, this.spiderX, this.spiderY, this.spiderZ, this.spiderYaw, false);
    } else if (!this.hasMovedThisRun) {
      this.spiderX = this.x + Math.sin(this.yaw) * 7.5;
      this.spiderZ = this.z + Math.cos(this.yaw) * 7.5;
      this.spiderY = THREE.MathUtils.lerp(this.spiderY, 0, Math.min(1, dt * 8));
      this.spiderYaw = this.yaw;
      this.spider.update(dt, 0, this.spiderX, this.spiderY, this.spiderZ, this.spiderYaw, false);
    } else {
      this.updateSpiderAI(dt, false);
    }

    // Check if baby tarantula catches the fly
    const spiderDist = holdSpider ? 999 : Math.hypot(this.x - this.spiderX, this.z - this.spiderZ);
    if (
      this.immortalityTimer > 0 &&
      spiderDist < 1.9 &&
      Math.abs(this.y - (this.spiderY + 1.0)) < 1.9
    ) {
      const nx = spiderDist > 0.01 ? (this.spiderX - this.x) / spiderDist : Math.sin(this.yaw);
      const nz = spiderDist > 0.01 ? (this.spiderZ - this.z) / spiderDist : Math.cos(this.yaw);
      this.spiderX = this.x + nx * 11;
      this.spiderZ = this.z + nz * 11;
      this.sound.playImmortalSmash();
      this.burst(this.x, this.y, this.z, 0xffe86b, 18);
    } else if (spiderDist < 1.55 && Math.abs(this.y - (this.spiderY + 1.0)) < 1.55 && this.invulnTimer <= 0) {
      if (this.shieldTimer > 0) {
        this.shieldTimer = 0;
        this.invulnTimer = PLAYER.INVULN_AFTER_ESCAPE;
        const nx = spiderDist > 0.01 ? (this.spiderX - this.x) / spiderDist : Math.sin(this.yaw);
        const nz = spiderDist > 0.01 ? (this.spiderZ - this.z) / spiderDist : Math.cos(this.yaw);
        this.spiderX = this.x + nx * 9.5;
        this.spiderZ = this.z + nz * 9.5;
        this.sound.playShieldBreak();
        this.callbacks.onFloatingText('BOUCLIER REPOUSSE LA MYGALE !', 'warn');
        this.burst(this.x, this.y, this.z, 0x5ef2a5, 16);
      } else {
        this.endRun('tarantula');
      }
    }

    // Golden immortality sparkles
    if (this.immortalityTimer > 0) {
      this.immortalTrailTimer -= dt;
      if (this.immortalTrailTimer <= 0) {
        this.immortalTrailTimer = 0.06;
        this.burst(
          this.x + (Math.random() - 0.5) * 1.1,
          this.y + (Math.random() - 0.5) * 0.7,
          this.z + (Math.random() - 0.5) * 1.1,
          0xffe97a,
          2
        );
      }
    }

    // Cyan speed-boost wind sparkles
    if (this.speedBoostTimer > 0) {
      this.boostTrailTimer -= dt;
      if (this.boostTrailTimer <= 0) {
        this.boostTrailTimer = 0.05;
        this.burst(
          this.x + (Math.random() - 0.5) * 0.9,
          this.y + (Math.random() - 0.5) * 0.5,
          this.z + (Math.random() - 0.5) * 0.9,
          0x3ef7ff,
          1
        );
      }
    }

    this.sound.setRunningState(true, Math.abs(this.currentSpeed) / SPEED.MAX_CRUISE, Math.abs(this.vy) > 0.6);
    this.setCamera(dt);
    this.emitHud();
  }

  private enterWebTrap(web: GameObstacle): void {
    this.trappedWeb = web;
    this.webTimeLeft = PLAYER.WEB_ESCAPE_TIMEOUT;
    this.x = web.x;
    this.y = web.centerY;
    this.z = web.z;
    this.vy = 0;
    this.input.resetHeld();
    this.sound.playWebTrap();
    this.callbacks.onFloatingText('PIÉGÉ DANS LA TOILE !', 'warn');
    this.burst(this.x, this.y, this.z, 0xffffff, 14);
    this.setState('trapped');
  }

  private smashObstacleImmortal(o: GameObstacle): void {
    this.world.removeObstacle(o);
    this.score += 50;
    this.sound.playImmortalSmash();
    this.burst(o.x, Math.max(this.y, 1), o.z, 0xffe86b, 20);
    this.callbacks.onFloatingText('IMMORTEL ! +50', 'gold');
    this.awardTreasure(getHatSkill(this.shop.getState().equippedPlayerHat).nearMissCurrency);
  }

  private awardTreasure(n: number): void {
    if (n <= 0) return;
    this.runCurrency += n;
    this.shop.addPollen(n);
  }

  private mushroomSmash(o: GameObstacle): void {
    this.world.removeObstacle(o);
    this.score += 40;
    this.awardTreasure(1);
    this.sound.playPollen();
    this.burst(o.x, Math.max(this.y, 1), o.z, 0x5ef2a5, 20);
    this.callbacks.onFloatingText('CHAPEAU AMANITE ! +1 Trésor', 'green');
  }

  private awardNearMiss(label: string): void {
    const skill = getHatSkill(this.shop.getState().equippedPlayerHat);
    const pts = Math.round(50 * (this.shop.getState().equippedPlayerHat === 'velvet_tophat' ? 1.15 : 1));
    this.score += pts;
    this.sound.playNearMiss();
    this.callbacks.onFloatingText(`${label} +${pts}`, 'green');
    this.awardTreasure(skill.nearMissCurrency);
  }

  private hit(o: GameObstacle, r: DefeatReason): void {
    if (this.invulnTimer > 0) return;
    if (this.shieldTimer > 0) this.breakShield(o);
    else this.endRun(r);
  }

  private breakShield(o: GameObstacle, label = 'BOUCLIER BRISÉ !'): void {
    this.shieldTimer = 0;
    this.invulnTimer = PLAYER.INVULN_AFTER_ESCAPE;
    this.sound.playShieldBreak();
    this.callbacks.onFloatingText(label, 'warn');
    this.burst(this.x, this.y, this.z, 0xffd66b, 16);
    this.shake = 0.35;
    this.world.removeObstacle(o);
  }

  private endRun(reason: DefeatReason): void {
    if (this.state === 'gameover') return;
    this.state = 'gameover';
    this.trappedWeb = null;
    this.input.resetHeld();
    this.sound.setRunningState(false, 0, false);
    this.sound.playGameOver();
    this.shake = 0.7;
    this.callbacks.onStateChange('gameover');
    const finalScore = Math.floor(this.score);
    const isNewBest = finalScore > this.bestScore;
    if (isNewBest) {
      this.bestScore = finalScore;
      localStorage.setItem('mouche_surfer_best_score', String(this.bestScore));
    }
    const summary: GameOverSummary = {
      score: finalScore,
      bestScore: this.bestScore,
      isNewBest,
      distance: Math.floor(this.distance),
      pollen: this.shop.getState().bankPollen,
      bankPollen: this.shop.getState().bankPollen,
      reason,
      reasonLabel: LABELS[reason],
    };
    this.callbacks.onGameOver(summary);
    this.emitHud();
  }

  private nearMiss(o: GameObstacle): void {
    if (!o.nearMissAwarded) {
      o.nearMissAwarded = true;
      this.awardNearMiss('ESQUIVE !');
    }
  }

  private takeStoryArtifactItem(c: GameCollectible): void {
    const idx = this.storyArtifacts.indexOf(c);
    if (idx >= 0) this.storyArtifacts.splice(idx, 1);
    this.refreshActiveArtifact();
  }

  private collect(c: GameCollectible): void {
    const cx = c.mesh.position.x;
    const cy = c.mesh.position.y;
    const cz = c.mesh.position.z;
    this.world.removeCollectible(c);
    const skill = getHatSkill(this.shop.getState().equippedPlayerHat);
    const dm = skill.powerupDurationMult;

    if (isCurrencyKind(c.kind)) {
      const isMega = c.kind === 'mega_currency';
      const base = isMega ? 5 : 1;
      let gain = base * skill.currencyMultiplier;
      let bonusLoot = false;
      if (skill.bonusLootChance > 0 && Math.random() < skill.bonusLootChance) {
        gain += 1;
        bonusLoot = true;
      }
      let comboBonus = false;
      if (this.gameMode === 'farm') {
        this.farmStreak++;
        this.farmComboTimer = 2.6;
        this.farmCombo = Math.min(5, Math.floor(this.farmStreak / 3) + 1);
        if (this.farmStreak % 5 === 0) {
          gain += 1;
          comboBonus = true;
        }
      }
      this.awardTreasure(gain);
      this.score += 15 * base;
      this.sound.playPollen();
      const color =
        c.kind === 'snowflake_coin'
          ? 0x8beeff
          : c.kind === 'ember_gem'
            ? 0xff6e2b
            : c.kind === 'sand_grain'
              ? 0xffcf5a
              : c.kind === 'acorn_gold'
                ? 0xf2a541
                : 0xffd54a;
      this.burst(cx, cy, cz, color, isMega ? 18 : 6);
      if (isMega) {
        this.callbacks.onFloatingText(`MÉGA TRÉSOR ! +${gain}`, 'gold');
      } else if (comboBonus) {
        this.callbacks.onFloatingText(`COMBO x${this.farmCombo} ! +1 Trésor`, 'gold');
      } else if (bonusLoot) {
        this.callbacks.onFloatingText('BUTIN BONUS ! +1 Trésor', 'gold');
      }
    } else if (c.kind === 'artifact_medallion') {
      this.medallionsCollected++;
      this.takeStoryArtifactItem(c);
      this.score += 300;
      this.sound.playArtifactFound();
      this.callbacks.onFloatingText(
        `MÉDAILLON TROUVÉ ! (${this.medallionsCollected}/${QUEST.MEDALLIONS_REQUIRED}) 🏅`,
        'gold'
      );
      this.burst(cx, cy, cz, 0x5ef2a5, 22);
    } else if (c.kind === 'artifact_key') {
      this.hasKey = true;
      this.takeStoryArtifactItem(c);
      this.score += 500;
      this.sound.playArtifactFound();
      this.callbacks.onFloatingText('CLÉ DORÉE TROUVÉE ! 🔑', 'gold');
      this.burst(cx, cy, cz, 0xffe066, 26);
    } else if (c.kind === 'magnet') {
      this.magnetTimer = PLAYER.MAGNET_DURATION * dm;
      this.sound.playPowerup();
      this.callbacks.onFloatingText(`FIOLE AIMANT ! ${Math.round(this.magnetTimer)}s 🧲`, 'purple');
      this.burst(cx, cy, cz, 0xb185ff, 12);
    } else if (c.kind === 'immortality_flask') {
      this.immortalityTimer = PLAYER.IMMORTALITY_DURATION * dm + skill.immortalityBonusSec;
      this.score += 120;
      this.sound.playImmortalityFlask();
      this.callbacks.onFloatingText(
        `FIOLE D'IMMORTALITÉ ! ${Math.round(this.immortalityTimer)}s ✨`,
        'gold'
      );
      this.burst(cx, cy, cz, 0xffe86b, 18);
    } else if (c.kind === 'speed_flask') {
      this.speedBoostTimer = PLAYER.SPEED_BOOST_DURATION * dm;
      this.score += 100;
      this.sound.playSpeedFlask();
      this.callbacks.onFloatingText('FLACON DE VITESSE ! ⚡', 'cyan');
      this.burst(cx, cy, cz, 0x3ef7ff, 14);
    } else {
      this.shieldTimer = PLAYER.SHIELD_DURATION * dm;
      this.sound.playPowerup();
      this.callbacks.onFloatingText('BOUCLIER LUCIOLE !', 'green');
      this.burst(cx, cy, cz, 0x5ef2a5, 12);
    }
  }

  private burst(x: number, y: number, z: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(0.065, 5, 4),
        new THREE.MeshBasicMaterial({ color })
      );
      m.position.set(x, y, z);
      this.scene.add(m);
      this.particles.push({
        mesh: m,
        life: 0.45,
        velocity: new THREE.Vector3(
          (Math.random() - 0.5) * 4.0,
          Math.random() * 3.5,
          (Math.random() - 0.5) * 4.0
        ),
      });
    }
  }

  private setCamera(dt: number): void {
    if (this.state === 'menu') {
      const desired = new THREE.Vector3(4.2, 3.8, 9.6);
      this.camera.position.lerp(desired, 1 - Math.exp(-dt * 4));
      this.camera.lookAt(new THREE.Vector3(-0.6, 1.8, -3));
      return;
    }

    if (this.state === 'shop') {
      const desired = new THREE.Vector3(0.2, 3.1, 9.4);
      this.camera.position.lerp(desired, 1 - Math.exp(-dt * 4));
      this.camera.lookAt(new THREE.Vector3(-1.9, 1.5, 0.2));
      return;
    }

    if (this.state === 'victory' && this.sanctuary) {
      const m = this.sanctuary.getMamaWorldPos();
      const a = this.elapsed * 0.35;
      const desired = new THREE.Vector3(m.x + Math.sin(a) * 15, m.y + 6.5, m.z + Math.cos(a) * 15);
      this.camera.position.lerp(desired, 1 - Math.exp(-dt * 2.5));
      this.camera.lookAt(m.x, m.y + 1.5, m.z);
      return;
    }

    if (this.state === 'trapped') {
      const orbitAngle = this.yaw + Math.sin(this.elapsed * 0.9) * 0.45;
      const desired = new THREE.Vector3(
        this.x + Math.sin(orbitAngle) * 7.8,
        this.y + 3.1,
        this.z + Math.cos(orbitAngle) * 7.8
      );
      this.camera.position.lerp(desired, 1 - Math.exp(-dt * 4));
      this.camera.lookAt(this.x, this.y, this.z);
      return;
    }

    if (this.castleCutsceneTimer > 0) {
      const prog = 1 - this.castleCutsceneTimer / 3.2;
      const desired = new THREE.Vector3(
        DUNGEON_CENTER_X + (1 - prog) * 11,
        2.8 + prog * 4.4,
        DUNGEON_START_Z + 33 - prog * 5
      );
      this.camera.position.lerp(desired, 1 - Math.exp(-dt * 4.5));
      this.camera.lookAt(DUNGEON_CENTER_X, 8.6 - prog * 3.2, DUNGEON_START_Z);
      return;
    }

    const fwdX = -Math.sin(this.yaw);
    const fwdZ = -Math.cos(this.yaw);
    const camDist = this.speedBoostTimer > 0 ? 10.6 : 9.4;

    const desired = new THREE.Vector3(
      this.x - fwdX * camDist,
      Math.max(2.6, this.y + 3.4),
      this.z - fwdZ * camDist
    );

    if (this.shake > 0) {
      desired.x += (Math.random() - 0.5) * this.shake;
      desired.y += (Math.random() - 0.5) * this.shake;
      this.shake = Math.max(0, this.shake - dt * 1.6);
    }

    this.biomePulseTimer = Math.max(0, this.biomePulseTimer - dt);
    const targetFov =
      (this.speedBoostTimer > 0 ? 74 : 64) +
      Math.sin((this.biomePulseTimer / 0.85) * Math.PI) * 3.5;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, Math.min(1, dt * 6));
      this.camera.updateProjectionMatrix();
    }

    this.camera.position.lerp(desired, 1 - Math.exp(-dt * 6.5));
    this.camera.lookAt(this.x + fwdX * 14, this.y + 0.3, this.z + fwdZ * 14);
  }

  private buildRadarBlips(): RadarBlip[] {
    const range = getHatSkill(this.shop.getState().equippedPlayerHat).radarRange;
    const cosY = Math.cos(this.yaw);
    const sinY = Math.sin(this.yaw);
    const toLocal = (wx: number, wz: number): { dx: number; dz: number } | null => {
      const rx = wx - this.x;
      const rz = wz - this.z;
      if (Math.hypot(rx, rz) > range) return null;
      // Rotate into fly's facing space (forward = -dz)
      const lx = rx * cosY - rz * sinY;
      const lz = rx * sinY + rz * cosY;
      return { dx: lx / range, dz: lz / range };
    };

    const blips: RadarBlip[] = [];
    const sp = toLocal(this.spiderX, this.spiderZ);
    if (sp) blips.push({ dx: sp.dx, dz: sp.dz, kind: 'spider' });

    for (const o of this.world.getActiveObstacles()) {
      const p = toLocal(o.x, o.z);
      if (!p) continue;
      if (o.kind === 'spider_web') blips.push({ dx: p.dx, dz: p.dz, kind: 'web' });
      else if (o.kind === 'predator_bird') blips.push({ dx: p.dx, dz: p.dz, kind: 'bird' });
      else if (
        o.kind === 'bramble_trap' ||
        o.kind === 'spore_trap' ||
        o.kind === 'desert_cactus' ||
        o.kind === 'ground_eruptor' ||
        o.kind === 'snow_crystal' ||
        o.kind === 'hell_lava_pillar'
      ) {
        blips.push({ dx: p.dx, dz: p.dz, kind: 'trap' });
      } else if (o.kind === 'deer_static' || o.kind === 'deer_crossing') {
        blips.push({ dx: p.dx, dz: p.dz, kind: 'deer' });
      } else if (isHardKind(o.kind)) {
        blips.push({ dx: p.dx, dz: p.dz, kind: 'hard_obstacle' });
      }
    }

    let pollenCount = 0;
    for (const c of this.world.getActiveCollectibles()) {
      const p = toLocal(c.mesh.position.x, c.mesh.position.z);
      if (!p) continue;
      if (c.kind === 'artifact_key' || c.kind === 'artifact_medallion') continue;
      if (c.kind === 'speed_flask') blips.push({ dx: p.dx, dz: p.dz, kind: 'flask' });
      else if (c.kind === 'immortality_flask') blips.push({ dx: p.dx, dz: p.dz, kind: 'immortality' });
      else if (c.kind === 'shield' || c.kind === 'magnet') {
        blips.push({ dx: p.dx, dz: p.dz, kind: 'powerup' });
      } else if (isCurrencyKind(c.kind) && pollenCount < 24) {
        pollenCount++;
        blips.push({ dx: p.dx, dz: p.dz, kind: 'pollen' });
      }
    }

    const rim = (wx: number, wz: number): { dx: number; dz: number } => {
      const rx = wx - this.x;
      const rz = wz - this.z;
      let dx = (rx * cosY - rz * sinY) / range;
      let dz = (rx * sinY + rz * cosY) / range;
      const m = Math.hypot(dx, dz);
      if (m > 0.94) {
        dx = (dx / m) * 0.94;
        dz = (dz / m) * 0.94;
      }
      return { dx, dz };
    };
    if (this.activeArtifact) {
      const p = rim(this.activeArtifact.mesh.position.x, this.activeArtifact.mesh.position.z);
      blips.push({
        dx: p.dx,
        dz: p.dz,
        kind: this.activeArtifact.kind === 'artifact_key' ? 'key' : 'medallion',
      });
    }
    if (this.gameMode === 'story' && this.sanctuary && !this.sanctuary.isOpened) {
      const p = rim(this.sanctuary.x, this.sanctuary.z);
      blips.push({ dx: p.dx, dz: p.dz, kind: 'cage' });
    }

    return blips;
  }

  private computeObjective(): { text: string; angle: number | null } {
    if (this.state === 'victory') return { text: 'Maman Mygale libérée ! 🎉', angle: null };
    if (this.endlessMode) return { text: 'Mode infini : survis et ramasse des Trésors !', angle: null };
    if (this.gameMode === 'farm') {
      return { text: 'Ferme libre : ramasse un maximum de Trésors ! 💰', angle: null };
    }
    if (
      this.gameMode === 'story' &&
      this.sanctuary &&
      !this.sanctuary.isOpened &&
      this.inArenaFlag &&
      !this.sanctuary.isDefeated
    ) {
      return {
        text: `Bats la Reine Mygale (${this.sanctuary.hp}/${this.sanctuary.maxHp} PV) · [F] ou Cristaux Dorés !`,
        angle: null,
      };
    }
    let text: string;
    if (this.nextArtifactStep < QUEST.MEDALLIONS_REQUIRED) {
      text = `Trouve le médaillon ${this.nextArtifactStep + 1}/${QUEST.MEDALLIONS_REQUIRED} 🏅`;
    } else if (this.nextArtifactStep === QUEST.MEDALLIONS_REQUIRED) {
      text = 'Trouve la clé dorée 🔑';
    } else {
      text = 'Insère tout à la cage de la Maman Mygale 🕸️';
    }
    let tx: number | null = null;
    let tz: number | null = null;
    if (this.activeArtifact) {
      tx = this.activeArtifact.mesh.position.x;
      tz = this.activeArtifact.mesh.position.z;
    } else if (this.sanctuary) {
      tx = this.sanctuary.x;
      tz = this.sanctuary.z;
    }
    if (tx === null || tz === null) return { text, angle: null };
    const rx = tx - this.x;
    const rz = tz - this.z;
    const lx = rx * Math.cos(this.yaw) - rz * Math.sin(this.yaw);
    const lz = rx * Math.sin(this.yaw) + rz * Math.cos(this.yaw);
    return { text, angle: Math.atan2(lx, -lz) };
  }

  private buildRadarTrail(range: number): Array<{ dx: number; dz: number }> {
    if (this.gameMode !== 'story' || this.z <= DUNGEON_START_Z) return [];
    const cosY = Math.cos(this.yaw);
    const sinY = Math.sin(this.yaw);
    const pts: Array<{ dx: number; dz: number }> = [];
    const n = 14;
    for (let i = 0; i < n; i++) {
      const raw = this.z + 18 - (i / (n - 1)) * 78;
      const wz = Math.min(14, Math.max(DUNGEON_START_Z, raw));
      const wx = getStoryTrailX(wz);
      const rx = wx - this.x;
      const rz = wz - this.z;
      pts.push({
        dx: (rx * cosY - rz * sinY) / range,
        dz: (rx * sinY + rz * cosY) / range,
      });
    }
    return pts;
  }

  private emitHud(): void {
    const wallet = this.shop.getState().bankPollen;
    const theme = BIOME_THEMES[this.currentBiome];
    const objective = this.computeObjective();
    const hatSkill = getHatSkill(this.shop.getState().equippedPlayerHat);
    const storyProgress =
      this.gameMode === 'story'
        ? THREE.MathUtils.clamp(-this.z / Math.abs(DUNGEON_ARENA_Z), 0, 1)
        : 0;
    const onMainTrail =
      this.gameMode === 'story' && this.z >= DUNGEON_START_Z
        ? Math.abs(this.x - getStoryTrailX(this.z)) <= 6.2
        : true;
    const hud: GameHUDState = {
      state: this.state,
      score: Math.floor(this.score),
      bestScore: this.bestScore,
      distance: Math.floor(this.distance),
      pollen: wallet,
      bankPollen: wallet,
      runCurrency: this.runCurrency,
      currencyIcon: theme.currencyIcon,
      currencyName: theme.currencyName,
      speedKmh: Math.round(Math.abs(this.currentSpeed) * 3.6),
      altitude: Math.round(this.y * 10) / 10,
      headingDeg: Math.round((((-this.yaw * 180) / Math.PI) % 360 + 360) % 360),
      dangerLevel: this.dangerLevel,
      dangerProgress: this.dangerProgress,
      biomeId: this.currentBiome,
      biomeName: BIOME_THEMES[this.currentBiome].badge,
      stumbleActive: this.stumbleTimer > 0,
      stumbleTimer: this.stumbleTimer / PLAYER.STUMBLE_RECOVERY_TIME,
      shieldTimer: this.shieldTimer,
      magnetTimer: this.magnetTimer,
      immortalityTimer: this.immortalityTimer,
      speedBoostTimer: this.speedBoostTimer,
      webTrapped: this.state === 'trapped',
      webEscapeCost: this.getWebEscapeCost(),
      webTimeLeft: this.webTimeLeft,
      webTimeMax: PLAYER.WEB_ESCAPE_TIMEOUT,
      hasKey: this.hasKey,
      medallionsCollected: this.medallionsCollected,
      keyInserted: this.keyInserted,
      medallionsInserted: this.medallionsInserted,
      cageSpawned: this.sanctuary !== null,
      nearCageWall: this.nearCageWall,
      canInsertAtWall: this.canInsertAtWall,
      questObjective: objective.text,
      objectiveAngle: objective.angle,
      radarBlips: this.state === 'playing' || this.state === 'trapped' ? this.buildRadarBlips() : [],
      mode: this.gameMode,
      storyChapter: this.gameMode === 'story' ? this.storyChapter : 0,
      storyChapterTitle: this.gameMode === 'story' ? CHAPTER_TITLES[this.storyChapter - 1] ?? '' : '',
      storyProgress,
      onMainTrail,
      activeHatId: this.shop.getState().equippedPlayerHat,
      activeHatSkillName: hatSkill.title,
      activeHatSkillBadge: hatSkill.shortBadge,
      farmCombo: this.farmCombo,
      radarTrailPoints: this.state === 'playing' || this.state === 'trapped' ? this.buildRadarTrail(hatSkill.radarRange) : [],
      bossActive:
        this.gameMode === 'story' &&
        this.sanctuary !== null &&
        !this.sanctuary.isOpened &&
        this.inArenaFlag,
      bossHp: this.sanctuary?.hp ?? 0,
      bossMaxHp: this.sanctuary?.maxHp ?? 100,
      bossDefeated: this.sanctuary?.isDefeated ?? false,
      castleCutsceneActive: this.castleCutsceneTimer > 0,
      muted: this.sound.isMuted(),
    };
    this.callbacks.onHudUpdate(hud);
  }
}
