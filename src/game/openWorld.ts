import * as THREE from 'three';
import { WORLD } from './constants';
import type { BiomeId, GameMode } from './types';
import {
  CollectibleKind,
  createBrambleTrap,
  createCollectible,
  createDeer,
  createDesertCactus,
  createDesertRuins,
  createFireArch,
  createFrostCrystal,
  createGroundEruptor,
  createIceArch,
  createLavaPillar,
  createPredatorBird,
  createSpiderWeb,
  createSporeTrap,
  createStackedTrunks,
  createSwingingLog,
  createThornGate,
  createTreeTrunk,
  GameCollectible,
  GameObstacle,
  placeObstacleAt,
} from './models/obstacles';
import { getTextures } from './textures';
import { DUNGEON_ARENA_Z, DUNGEON_CORRIDOR_END_Z, DUNGEON_START_Z } from './models/dungeon';

export type { BiomeId };

export const STORY_BIOME_SPAN = 220;
export const STORY_SANCTUARY_Z = DUNGEON_ARENA_Z;
export const STORY_ARTIFACT_Z: readonly number[] = [-175, -395, -615, -830];
export const DUNGEON_CENTER_X =
  Math.sin(DUNGEON_START_Z * 0.017) * 14 + Math.sin(DUNGEON_START_Z * 0.0062) * 22;

function rawStorySineX(z: number): number {
  return Math.sin(z * 0.017) * 14 + Math.sin(z * 0.0062) * 22;
}

export function getStoryTrailX(z: number): number {
  if (z <= DUNGEON_START_Z) return DUNGEON_CENTER_X;
  if (z < -830) {
    const t = Math.max(0, Math.min(1, (z - -830) / (DUNGEON_START_Z - -830)));
    const s = t * t * (3 - 2 * t);
    return rawStorySineX(z) * (1 - s) + DUNGEON_CENTER_X * s;
  }
  return rawStorySineX(z);
}

export function getStoryTrailTangentYaw(z: number): number {
  const dxDz = getStoryTrailX(z + 0.5) - getStoryTrailX(z - 0.5);
  return Math.atan2(dxDz, 1);
}

export function getStoryBiomeAtZ(z: number): BiomeId {
  const dist = -z;
  if (dist < STORY_BIOME_SPAN) return 'forest';
  if (dist < STORY_BIOME_SPAN * 2) return 'desert';
  if (dist < STORY_BIOME_SPAN * 3) return 'snow';
  if (dist < STORY_BIOME_SPAN * 4) return 'autumn_glade';
  return 'hell';
}

export interface BiomeTheme {
  name: string;
  badge: string;
  subtitle: string;
  sky: number;
  fog: number;
  fogDensity: number;
  sun: number;
  hemiTop: number;
  hemiBottom: number;
  currencyKind: CollectibleKind;
  currencyIcon: string;
  currencyName: string;
}

export const BIOME_THEMES: Record<BiomeId, BiomeTheme> = {
  forest: {
    name: 'Forêt Lumineuse',
    badge: '🌲 Forêt Lumineuse',
    subtitle: 'Canopée dorée et clairières enchantées',
    sky: 0x72c0de,
    fog: 0x9ed8cf,
    fogDensity: 0.0042,
    sun: 0xfff1cf,
    hemiTop: 0xc8f0ff,
    hemiBottom: 0x3f7540,
    currencyKind: 'pollen',
    currencyIcon: '🌼',
    currencyName: 'Pollen',
  },
  desert: {
    name: 'Désert Doré',
    badge: '🏜️ Désert Doré',
    subtitle: 'Dunes brûlantes, cactus et ruines anciennes',
    sky: 0xf5be72,
    fog: 0xf2cf91,
    fogDensity: 0.0038,
    sun: 0xffe3a3,
    hemiTop: 0xffe9bd,
    hemiBottom: 0xb88644,
    currencyKind: 'sand_grain',
    currencyIcon: '🏜️',
    currencyName: 'Grains de sable',
  },
  snow: {
    name: 'Montagnes Enneigées',
    badge: '❄️ Montagnes Enneigées',
    subtitle: 'Sommets glacés et stalactites de givre',
    sky: 0xb8def5,
    fog: 0xdff2ff,
    fogDensity: 0.0045,
    sun: 0xf2faff,
    hemiTop: 0xffffff,
    hemiBottom: 0x7fa9c9,
    currencyKind: 'snowflake_coin',
    currencyIcon: '❄️',
    currencyName: 'Flocons',
  },
  autumn_glade: {
    name: "Forêt d'Automne",
    badge: "🍂 Forêt d'Automne",
    subtitle: 'Sous-bois cuivrés et pièges de ronces',
    sky: 0xe8a87c,
    fog: 0xebc8a4,
    fogDensity: 0.0044,
    sun: 0xffdfb0,
    hemiTop: 0xffe0c4,
    hemiBottom: 0x6b4f2b,
    currencyKind: 'acorn_gold',
    currencyIcon: '🌰',
    currencyName: "Glands d'or",
  },
  hell: {
    name: 'Donjon de la Reine Mygale',
    badge: '🏰 Donjon de l’Enfer 🔥',
    subtitle: 'Couloirs de lave, herses et Salle du Trône de la Reine Mygale',
    sky: 0x521218,
    fog: 0x8c2318,
    fogDensity: 0.0046,
    sun: 0xff8c42,
    hemiTop: 0xff6b4a,
    hemiBottom: 0x3a0c0c,
    currencyKind: 'ember_gem',
    currencyIcon: '🔥',
    currencyName: 'Braises',
  },
};

export interface WorldTree {
  x: number;
  z: number;
  radius: number;
  height: number;
}

interface LoadedChunk {
  cx: number;
  cz: number;
  group: THREE.Group;
  trees: WorldTree[];
  obstacles: GameObstacle[];
  collectibles: GameCollectible[];
}

export class OpenWorldForest {
  public readonly group = new THREE.Group();
  private chunks = new Map<string, LoadedChunk>();
  private dynamicGroup = new THREE.Group();
  private dynamicObstacles: GameObstacle[] = [];
  private dynamicCollectibles: GameCollectible[] = [];

  private skyGroup = new THREE.Group();
  private clouds: THREE.Group[] = [];
  private sunMotes!: THREE.Points;
  private moteOffsets!: Float32Array;
  private motePhases!: Float32Array;
  private elapsed = 0;

  private lastCenterCx = NaN;
  private lastCenterCz = NaN;
  private currentBiome: BiomeId = 'forest';
  private gameMode: GameMode = 'story';

  // Shared bright sunlit woodland & biome materials
  private groundMat: THREE.MeshStandardMaterial;
  private desertGroundMat: THREE.MeshStandardMaterial;
  private snowGroundMat: THREE.MeshStandardMaterial;
  private autumnGroundMat: THREE.MeshStandardMaterial;
  private hellGroundMat: THREE.MeshStandardMaterial;
  private obsidianMat: THREE.MeshStandardMaterial;
  private lavaGlowMat: THREE.MeshStandardMaterial;
  private snowPineMat: THREE.MeshStandardMaterial;
  private snowCapMat: THREE.MeshStandardMaterial;
  private sandstoneMat: THREE.MeshStandardMaterial;
  private barkMat: THREE.MeshStandardMaterial;
  private pineBrightMat: THREE.MeshStandardMaterial;
  private pineMidMat: THREE.MeshStandardMaterial;
  private oakLeafMat: THREE.MeshStandardMaterial;
  private autumnOrangeMat: THREE.MeshStandardMaterial;
  private autumnGoldMat: THREE.MeshStandardMaterial;
  private autumnCrimsonMat: THREE.MeshStandardMaterial;
  private fernMat: THREE.MeshStandardMaterial;
  private rockMat: THREE.MeshStandardMaterial;
  private flowerMats: THREE.MeshStandardMaterial[];

  constructor() {
    const tex = getTextures();
    this.groundMat = new THREE.MeshStandardMaterial({
      map: tex.ground,
      roughness: 0.94,
      metalness: 0.0,
    });
    this.desertGroundMat = new THREE.MeshStandardMaterial({
      map: tex.desertGround,
      roughness: 0.95,
      metalness: 0.0,
    });
    this.snowGroundMat = new THREE.MeshStandardMaterial({
      map: tex.snowGround,
      roughness: 0.88,
      metalness: 0.04,
    });
    this.snowPineMat = new THREE.MeshStandardMaterial({
      color: 0x2d5e58,
      roughness: 0.86,
      flatShading: true,
    });
    this.snowCapMat = new THREE.MeshStandardMaterial({
      color: 0xf2f9ff,
      roughness: 0.82,
      flatShading: true,
    });
    this.autumnGroundMat = new THREE.MeshStandardMaterial({
      map: tex.autumnGround,
      roughness: 0.94,
      metalness: 0.0,
    });
    this.hellGroundMat = new THREE.MeshStandardMaterial({
      map: tex.hellGround,
      roughness: 0.9,
      metalness: 0.08,
    });
    this.obsidianMat = new THREE.MeshStandardMaterial({
      color: 0x221218,
      roughness: 0.86,
      flatShading: true,
    });
    this.lavaGlowMat = new THREE.MeshStandardMaterial({
      color: 0xff8c2b,
      emissive: 0xff3300,
      emissiveIntensity: 1.45,
      roughness: 0.3,
    });
    this.sandstoneMat = new THREE.MeshStandardMaterial({
      color: 0xc99658,
      roughness: 0.9,
      flatShading: true,
    });
    this.barkMat = new THREE.MeshStandardMaterial({
      map: tex.bark,
      roughness: 0.9,
      color: 0xa47d5f,
    });
    this.pineBrightMat = new THREE.MeshStandardMaterial({
      color: 0x2d7f46,
      roughness: 0.85,
      flatShading: true,
    });
    this.pineMidMat = new THREE.MeshStandardMaterial({
      color: 0x22663a,
      roughness: 0.88,
      flatShading: true,
    });
    this.oakLeafMat = new THREE.MeshStandardMaterial({
      color: 0x4b9e49,
      roughness: 0.84,
      flatShading: true,
    });
    this.autumnOrangeMat = new THREE.MeshStandardMaterial({
      color: 0xd96b27,
      roughness: 0.84,
      flatShading: true,
    });
    this.autumnGoldMat = new THREE.MeshStandardMaterial({
      color: 0xe8a331,
      roughness: 0.84,
      flatShading: true,
    });
    this.autumnCrimsonMat = new THREE.MeshStandardMaterial({
      color: 0xb83b2e,
      roughness: 0.86,
      flatShading: true,
    });
    this.fernMat = new THREE.MeshStandardMaterial({
      color: 0x3b8f42,
      roughness: 0.82,
      side: THREE.DoubleSide,
    });
    this.rockMat = new THREE.MeshStandardMaterial({
      color: 0x67756f,
      roughness: 0.9,
      flatShading: true,
    });
    this.flowerMats = [
      new THREE.MeshBasicMaterial({ color: 0xfff3b0 }) as unknown as THREE.MeshStandardMaterial,
      new THREE.MeshBasicMaterial({ color: 0xffd1e3 }) as unknown as THREE.MeshStandardMaterial,
      new THREE.MeshBasicMaterial({ color: 0xbde8ff }) as unknown as THREE.MeshStandardMaterial,
    ];

    this.group.add(this.dynamicGroup);
    this.buildSkyAndSun();
    this.buildSunMotes();
  }

  private buildSkyAndSun(): void {
    // Bright golden sun disc + soft halo high in the sky
    const sun = new THREE.Mesh(
      new THREE.CircleGeometry(10.5, 28),
      new THREE.MeshBasicMaterial({ color: 0xfff8cf, fog: false })
    );
    sun.position.set(42, 68, -110);
    sun.lookAt(0, 0, 0);
    this.skyGroup.add(sun);

    const halo = new THREE.Mesh(
      new THREE.CircleGeometry(28, 28),
      new THREE.MeshBasicMaterial({
        color: 0xffeaa1,
        fog: false,
        transparent: true,
        opacity: 0.28,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    halo.position.set(43, 69, -112);
    halo.lookAt(0, 0, 0);
    this.skyGroup.add(halo);

    // Stylized sunlit low-poly clouds drifting softly overhead
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xf7fbff,
      emissive: 0xdff2ff,
      emissiveIntensity: 0.35,
      roughness: 0.9,
      fog: false,
    });
    for (let i = 0; i < 10; i++) {
      const cloud = new THREE.Group();
      const puffs = 3 + (i % 3);
      for (let p = 0; p < puffs; p++) {
        const r = 4.2 + Math.random() * 3.2;
        const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), cloudMat);
        puff.position.set((p - 1) * 4.6, (Math.random() - 0.5) * 1.4, (Math.random() - 0.5) * 2.5);
        puff.scale.set(1.25, 0.55, 1.0);
        cloud.add(puff);
      }
      cloud.position.set(
        (Math.random() - 0.5) * 220,
        42 + Math.random() * 14,
        (Math.random() - 0.5) * 220
      );
      this.clouds.push(cloud);
      this.skyGroup.add(cloud);
    }

    this.group.add(this.skyGroup);
  }

  private buildSunMotes(): void {
    const count = 220;
    const positions = new Float32Array(count * 3);
    this.moteOffsets = new Float32Array(count * 3);
    this.motePhases = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const ox = (Math.random() - 0.5) * 90;
      const oy = 0.8 + Math.random() * 11;
      const oz = (Math.random() - 0.5) * 90;
      this.moteOffsets[i * 3] = ox;
      this.moteOffsets[i * 3 + 1] = oy;
      this.moteOffsets[i * 3 + 2] = oz;
      positions[i * 3] = ox;
      positions[i * 3 + 1] = oy;
      positions[i * 3 + 2] = oz;
      this.motePhases[i] = Math.random() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      map: getTextures().firefly,
      size: 0.5,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.sunMotes = new THREE.Points(geo, mat);
    this.group.add(this.sunMotes);
  }

  public getBiome(): BiomeId {
    return this.currentBiome;
  }

  public setBiome(biome: BiomeId, playerX: number, playerZ: number, dangerLevel: number): void {
    if (this.currentBiome === biome) return;
    this.currentBiome = biome;

    const centerCx = Math.round(playerX / WORLD.CHUNK_SIZE);
    const centerCz = Math.round(playerZ / WORLD.CHUNK_SIZE);
    const r = WORLD.VIEW_CHUNKS_RADIUS;

    // Immediately regenerate the outer ring of distant chunks in the new biome!
    for (let dz = -r; dz <= r; dz++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dz)) < r) continue;
        const cx = centerCx + dx;
        const cz = centerCz + dz;
        const key = `${cx},${cz}`;
        const existing = this.chunks.get(key);
        if (existing) this.group.remove(existing.group);
        this.chunks.set(key, this.generateChunk(cx, cz, dangerLevel));
      }
    }
  }

  public forceRegenerateBiome(
    biome: BiomeId,
    playerX: number,
    playerZ: number,
    dangerLevel: number
  ): void {
    this.currentBiome = biome;

    for (const chunk of this.chunks.values()) {
      this.group.remove(chunk.group);
    }
    this.chunks.clear();

    for (const obs of this.dynamicObstacles) {
      this.dynamicGroup.remove(obs.mesh);
    }
    this.dynamicObstacles = [];

    const centerCx = Math.round(playerX / WORLD.CHUNK_SIZE);
    const centerCz = Math.round(playerZ / WORLD.CHUNK_SIZE);
    this.lastCenterCx = centerCx;
    this.lastCenterCz = centerCz;

    const r = WORLD.VIEW_CHUNKS_RADIUS;
    for (let dz = -r; dz <= r; dz++) {
      for (let dx = -r; dx <= r; dx++) {
        const cx = centerCx + dx;
        const cz = centerCz + dz;
        this.chunks.set(`${cx},${cz}`, this.generateChunk(cx, cz, dangerLevel));
      }
    }
  }

  public reset(dangerLevel: number, mode: GameMode = 'story'): void {
    this.gameMode = mode;
    this.currentBiome = 'forest';
    for (const chunk of this.chunks.values()) {
      this.group.remove(chunk.group);
    }
    this.chunks.clear();

    for (const obs of this.dynamicObstacles) {
      this.dynamicGroup.remove(obs.mesh);
    }
    this.dynamicObstacles = [];

    for (const col of this.dynamicCollectibles) {
      this.dynamicGroup.remove(col.mesh);
    }
    this.dynamicCollectibles = [];

    this.lastCenterCx = NaN;
    this.lastCenterCz = NaN;
    this.update(0, 0, 0, dangerLevel);

    // Add welcoming starter pollen line + flasks + intro obstacles in safe glade!
    const starterChunk = this.chunks.get('0,0');
    if (starterChunk) {
      for (let i = 0; i < 6; i++) {
        const zPos = -8 - i * 3.0;
        const xPos = mode === 'story' ? getStoryTrailX(zPos) : 0;
        const orb = createCollectible('pollen', 1, 1.5 + (i % 2) * 0.25, zPos, xPos);
        starterChunk.collectibles.push(orb);
        starterChunk.group.add(orb.mesh);
      }
      if (mode === 'farm') {
        const mega = createCollectible('mega_currency', 1, 2.0, -16, 4.5);
        starterChunk.collectibles.push(mega);
        starterChunk.group.add(mega.mesh);
      }
      const flask = createCollectible('speed_flask', 1, 1.6, -26, 2.5);
      starterChunk.collectibles.push(flask);
      starterChunk.group.add(flask.mesh);
      const magnet = createCollectible('magnet', 1, 1.8, -18, -5);
      starterChunk.collectibles.push(magnet);
      starterChunk.group.add(magnet.mesh);
      const immortal = createCollectible('immortality_flask', 1, 2.0, -28, 6);
      starterChunk.collectibles.push(immortal);
      starterChunk.group.add(immortal.mesh);
      // Showcase spider web, intro thorn gate, pop-up ground eruptor & predator bird!
      const introWeb = createSpiderWeb(-8.5, 2.3, -22, 0.35);
      starterChunk.obstacles.push(introWeb);
      starterChunk.group.add(introWeb.mesh);
      const introGate = createThornGate(mode === 'story' ? getStoryTrailX(-38) : 0, -38, 0);
      starterChunk.obstacles.push(introGate);
      starterChunk.group.add(introGate.mesh);
      const introEruptor = createGroundEruptor(4.5, -24, 'forest');
      starterChunk.obstacles.push(introEruptor);
      starterChunk.group.add(introEruptor.mesh);
      const introBird = createPredatorBird(9, 4.2, -32, 'forest');
      introBird.birdOrbitRadius = 6.5;
      starterChunk.obstacles.push(introBird);
      starterChunk.group.add(introBird.mesh);
    }
  }

  private createTreeMesh(biome: BiomeId): { mesh: THREE.Group; scale: number } {
    const g = new THREE.Group();
    const scale = 0.85 + Math.random() * 0.55;

    if (biome === 'hell') {
      // Ruined Volcanic Castle Watchtower with glowing lava slit windows & blazing magma brazier!
      const h = 8.5 + Math.random() * 4.5;
      const tower = new THREE.Mesh(new THREE.BoxGeometry(2.2, h, 2.2), this.obsidianMat);
      tower.position.y = h / 2;
      tower.castShadow = true;
      tower.receiveShadow = true;
      g.add(tower);

      for (const zSign of [-1, 1]) {
        const slit = new THREE.Mesh(new THREE.BoxGeometry(0.32, h * 0.45, 0.12), this.lavaGlowMat);
        slit.position.set(0, h * 0.55, zSign * 1.12);
        g.add(slit);
      }

      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.9, 0.68), this.obsidianMat);
          merlon.position.set(sx * 0.85, h + 0.42, sz * 0.85);
          g.add(merlon);
        }
      }

      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.85, 2.2, 6), this.lavaGlowMat);
      flame.position.y = h + 1.15;
      g.add(flame);

      g.scale.setScalar(scale);
      return { mesh: g, scale };
    }

    if (biome === 'desert') {
      // Alternate between Desert Palm Trees & Sandstone Mesa Pillars!
      if (Math.random() > 0.38) {
        const trunkH = 9.5 + Math.random() * 3.0;
        const palmTrunk = new THREE.Mesh(
          new THREE.CylinderGeometry(0.28, 0.48, trunkH, 7),
          this.barkMat
        );
        palmTrunk.position.y = trunkH / 2;
        palmTrunk.rotation.z = (Math.random() - 0.5) * 0.14;
        palmTrunk.castShadow = true;
        g.add(palmTrunk);

        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const frond = new THREE.Mesh(new THREE.ConeGeometry(0.7, 3.6, 4), this.oakLeafMat);
          frond.position.set(Math.cos(a) * 1.4, trunkH - 0.15, Math.sin(a) * 1.4);
          frond.rotation.z = -Math.cos(a) * 1.18;
          frond.rotation.x = Math.sin(a) * 1.18;
          frond.castShadow = true;
          g.add(frond);
        }
      } else {
        const pillarH = 7.5 + Math.random() * 5.0;
        const mesa = new THREE.Mesh(
          new THREE.CylinderGeometry(1.1, 1.85, pillarH, 6),
          this.sandstoneMat
        );
        mesa.position.y = pillarH / 2;
        mesa.castShadow = true;
        mesa.receiveShadow = true;
        g.add(mesa);
      }
      g.scale.setScalar(scale);
      return { mesh: g, scale };
    }

    const isPine = Math.random() > 0.4;
    const trunkH = isPine ? 10.5 + Math.random() * 3.5 : 8.5 + Math.random() * 3.2;
    const trunkR = 0.42 + Math.random() * 0.25;

    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(trunkR * 0.62, trunkR * 1.15, trunkH, 7),
      this.barkMat
    );
    trunk.position.y = trunkH / 2;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    g.add(trunk);

    const isAutumn = biome === 'autumn_glade';
    const isSnow = biome === 'snow';
    if (isPine || isSnow) {
      for (let i = 0; i < 4; i++) {
        const mat = isSnow
          ? i % 2 === 0
            ? this.snowCapMat
            : this.snowPineMat
          : isAutumn
          ? i % 2 === 0
            ? this.autumnOrangeMat
            : this.autumnGoldMat
          : i % 2 === 0
          ? this.pineBrightMat
          : this.pineMidMat;
        const foliage = new THREE.Mesh(
          new THREE.ConeGeometry(3.0 - i * 0.52, 3.6 - i * 0.32, 7),
          mat
        );
        foliage.position.y = trunkH * 0.42 + i * 2.0;
        foliage.rotation.y = i * 0.65;
        foliage.castShadow = true;
        g.add(foliage);
      }
    } else {
      for (let c = 0; c < 4; c++) {
        const mat = isAutumn
          ? c % 3 === 0
            ? this.autumnCrimsonMat
            : c % 2 === 0
            ? this.autumnOrangeMat
            : this.autumnGoldMat
          : c % 2 === 0
          ? this.oakLeafMat
          : this.pineBrightMat;
        const puff = new THREE.Mesh(
          new THREE.DodecahedronGeometry(2.0 + Math.random() * 0.9, 0),
          mat
        );
        puff.position.set(
          (Math.random() - 0.5) * 2.4,
          trunkH - 0.6 + (Math.random() - 0.3) * 1.6,
          (Math.random() - 0.5) * 2.4
        );
        puff.scale.y = 0.72;
        puff.castShadow = true;
        g.add(puff);
      }
    }

    g.scale.setScalar(scale);
    return { mesh: g, scale };
  }

  private buildStoryTrailInChunk(
    chunkGroup: THREE.Group,
    cx: number,
    baseZ: number,
    size: number,
    biome: BiomeId
  ): void {
    const zMin = Math.max(DUNGEON_START_Z, baseZ - size / 2);
    const zMax = Math.min(14, baseZ + size / 2);
    if (zMin >= zMax) return;

    const midZ = (zMin + zMax) * 0.5;
    if (Math.round(getStoryTrailX(midZ) / size) !== cx) return;

    const colors: Record<BiomeId, { road: number; curb: number; emissive: number }> = {
      forest: { road: 0xc29e65, curb: 0xffe478, emissive: 0xd99b18 },
      desert: { road: 0xd9a262, curb: 0x4df5ff, emissive: 0x0ca6b8 },
      snow: { road: 0xd2ecff, curb: 0x8beeff, emissive: 0x1ca3d6 },
      autumn_glade: { road: 0xa86436, curb: 0xffd166, emissive: 0xcc6b12 },
      hell: { road: 0x3b1f24, curb: 0xff5a1f, emissive: 0xff2600 },
    };
    const pal = colors[biome];

    const roadMat = new THREE.MeshStandardMaterial({
      color: pal.road,
      roughness: 0.88,
      metalness: 0.04,
      side: THREE.DoubleSide,
    });
    const curbMat = new THREE.MeshStandardMaterial({
      color: pal.curb,
      emissive: pal.emissive,
      emissiveIntensity: 1.05,
      roughness: 0.25,
      side: THREE.DoubleSide,
    });

    const buildRibbon = (halfWidth: number, y: number, offsetX: number, mat: THREE.Material): void => {
      const slices = 12;
      const positions: number[] = [];
      const indices: number[] = [];
      for (let i = 0; i <= slices; i++) {
        const z = THREE.MathUtils.lerp(zMin, zMax, i / slices);
        const tx = getStoryTrailX(z) + offsetX;
        positions.push(tx - halfWidth, y, z, tx + halfWidth, y, z);
        if (i < slices) {
          const base = i * 2;
          indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, mat);
      mesh.receiveShadow = true;
      chunkGroup.add(mesh);
    };

    buildRibbon(3.7, 0.06, 0, roadMat);
    buildRibbon(0.175, 0.11, -3.7, curbMat);
    buildRibbon(0.175, 0.11, 3.7, curbMat);

    // Alternating lantern guide posts & floating forward chevrons along the Sentier Principal
    const postMat = new THREE.MeshStandardMaterial({ color: 0x453022, roughness: 0.88 });
    const lanternMat = new THREE.MeshStandardMaterial({
      color: pal.curb,
      emissive: pal.emissive,
      emissiveIntensity: 1.65,
      roughness: 0.2,
    });
    const chevMat = new THREE.MeshBasicMaterial({
      color: pal.curb,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    const firstZ = Math.floor(zMax / 15) * 15;
    for (let pz = firstZ; pz >= zMin; pz -= 15) {
      const tx = getStoryTrailX(pz);
      const yaw = getStoryTrailTangentYaw(pz);
      const side = Math.abs(Math.round(pz / 15)) % 2 === 0 ? -1 : 1;

      const post = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 2.35, 6), postMat);
      pole.position.y = 1.18;
      post.add(pole);
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), lanternMat);
      orb.position.y = 2.48;
      post.add(orb);
      post.position.set(tx + side * 4.2, 0, pz);
      chunkGroup.add(post);

      const chevron = new THREE.Group();
      const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.08, 0.16), chevMat);
      leftArm.position.set(-0.32, 0, 0);
      leftArm.rotation.y = 0.55;
      chevron.add(leftArm);
      const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.08, 0.16), chevMat);
      rightArm.position.set(0.32, 0, 0);
      rightArm.rotation.y = -0.55;
      chevron.add(rightArm);
      chevron.position.set(tx, 1.65, pz);
      chevron.rotation.y = yaw;
      chunkGroup.add(chevron);
    }
  }

  private generateChunk(cx: number, cz: number, dangerLevel: number): LoadedChunk {
    const size = WORLD.CHUNK_SIZE;
    const baseX = cx * size;
    const baseZ = cz * size;
    const chunkGroup = new THREE.Group();
    const trees: WorldTree[] = [];
    const obstacles: GameObstacle[] = [];
    const collectibles: GameCollectible[] = [];

    const biome = this.gameMode === 'story' ? getStoryBiomeAtZ(baseZ) : this.currentBiome;
    const floorMat =
      biome === 'desert'
        ? this.desertGroundMat
        : biome === 'snow'
        ? this.snowGroundMat
        : biome === 'hell'
        ? this.hellGroundMat
        : biome === 'autumn_glade'
        ? this.autumnGroundMat
        : this.groundMat;

    // Ground plane for this chunk
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(size, size), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(baseX, 0, baseZ);
    floor.receiveShadow = true;
    chunkGroup.add(floor);

    if (this.gameMode === 'story') {
      this.buildStoryTrailInChunk(chunkGroup, cx, baseZ, size, biome);
    }

    const inDungeonZone = (wx: number, wz: number): boolean =>
      this.gameMode === 'story' &&
      wz <= DUNGEON_START_Z + 14 &&
      Math.abs(wx - DUNGEON_CENTER_X) < 34;

    if (
      this.gameMode === 'story' &&
      baseZ <= DUNGEON_START_Z + 22 &&
      Math.abs(baseX - DUNGEON_CENTER_X) < 44
    ) {
      // Keep enclosed Lava Dungeon clean of random outdoor clutter; add centered embers & pre-boss pickup
      if (Math.round(DUNGEON_CENTER_X / size) === cx) {
        const zHigh = Math.min(DUNGEON_START_Z - 8, baseZ + size / 2);
        const zLow = Math.max(DUNGEON_CORRIDOR_END_Z + 8, baseZ - size / 2);
        for (let ez = Math.floor(zHigh / 8) * 8; ez >= zLow; ez -= 8) {
          const gem = createCollectible('ember_gem', 1, 2.0, ez, DUNGEON_CENTER_X);
          collectibles.push(gem);
          chunkGroup.add(gem.mesh);
        }
        const preBossZ = -998;
        if (preBossZ >= baseZ - size / 2 && preBossZ < baseZ + size / 2) {
          const boost = createCollectible('shield', 1, 2.5, preBossZ, DUNGEON_CENTER_X);
          collectibles.push(boost);
          chunkGroup.add(boost.mesh);
        }
      }
      this.group.add(chunkGroup);
      return { cx, cz, group: chunkGroup, trees, obstacles, collectibles };
    }

    const safeGlade = (wx: number, wz: number): boolean => Math.hypot(wx, wz) < 17;
    const onStoryTrail = (wx: number, wz: number): boolean =>
      this.gameMode === 'story' &&
      wz <= 14 &&
      wz >= DUNGEON_START_Z &&
      Math.abs(wx - getStoryTrailX(wz)) < 6.8;
    const isTooClose = (wx: number, wz: number, minDist: number): boolean => {
      for (const t of trees) {
        if (Math.hypot(wx - t.x, wz - t.z) < minDist) return true;
      }
      for (const o of obstacles) {
        if (Math.hypot(wx - o.x, wz - o.z) < minDist) return true;
      }
      return false;
    };

    const pickSpot = (minDist = 5.5, allowGlade = false, avoidTrail = false): { x: number; z: number } | null => {
      for (let attempt = 0; attempt < 22; attempt++) {
        const wx = baseX + (Math.random() - 0.5) * (size - 4.5);
        const wz = baseZ + (Math.random() - 0.5) * (size - 4.5);
        if (!allowGlade && safeGlade(wx, wz)) continue;
        if (inDungeonZone(wx, wz)) continue;
        if (avoidTrail && onStoryTrail(wx, wz)) continue;
        if (!isTooClose(wx, wz, minDist)) return { x: wx, z: wz };
      }
      return null;
    };

    // Trees / Palms / Mesas
    const treeCount = biome === 'desert' ? 5 + Math.floor(Math.random() * 3) : 7 + Math.floor(Math.random() * 4);
    for (let i = 0; i < treeCount; i++) {
      const spot = pickSpot(6.4, false, true);
      if (!spot) continue;
      const { mesh, scale } = this.createTreeMesh(biome);
      mesh.position.set(spot.x, 0, spot.z);
      mesh.rotation.y = Math.random() * Math.PI * 2;
      chunkGroup.add(mesh);
      trees.push({
        x: spot.x,
        z: spot.z,
        radius: (biome === 'desert' ? 0.95 : 0.72) * scale,
        height: 10 * scale,
      });
    }

    // Scenic ferns, boulders & wildflowers
    for (let f = 0; f < 10; f++) {
      const fx = baseX + (Math.random() - 0.5) * (size - 2);
      const fz = baseZ + (Math.random() - 0.5) * (size - 2);
      if (f < 6) {
        const fern = new THREE.Group();
        const bladeGeo = new THREE.ConeGeometry(0.24, 1.15, 3);
        for (let b = 0; b < 5; b++) {
          const a = (b / 5) * Math.PI * 2;
          const blade = new THREE.Mesh(bladeGeo, this.fernMat);
          blade.position.set(Math.cos(a) * 0.22, 0.35, Math.sin(a) * 0.22);
          blade.rotation.z = -Math.cos(a) * 0.8;
          blade.rotation.x = Math.sin(a) * 0.8;
          fern.add(blade);
        }
        fern.position.set(fx, 0, fz);
        chunkGroup.add(fern);
      } else {
        const rock = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.55 + Math.random() * 0.45, 0),
          this.rockMat
        );
        rock.scale.set(1.3, 0.65, 1.1);
        rock.position.set(fx, 0.22, fz);
        rock.rotation.set(Math.random(), Math.random(), Math.random());
        chunkGroup.add(rock);
      }
    }

    for (let fl = 0; fl < 6; fl++) {
      const fx = baseX + (Math.random() - 0.5) * (size - 3);
      const fz = baseZ + (Math.random() - 0.5) * (size - 3);
      const mat = this.flowerMats[fl % this.flowerMats.length];
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 5), mat);
      dot.position.set(fx, 0.14, fz);
      chunkGroup.add(dot);
    }

    // Warm sunlit god-ray shaft
    const ray = new THREE.Mesh(
      new THREE.ConeGeometry(5.2, 24, 12, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xfff5c2,
        transparent: true,
        opacity: 0.055,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      })
    );
    ray.position.set(baseX + (Math.random() - 0.5) * 14, 11.5, baseZ + (Math.random() - 0.5) * 14);
    ray.rotation.z = 0.24;
    chunkGroup.add(ray);

    // --- Biome-specific & Difficulty-scaled obstacles & traps ---
    if (biome === 'desert') {
      // Custom Desert Saguaro Cacti (2..4 per chunk)
      const cactusCount = 2 + Math.min(2, Math.floor(dangerLevel / 2));
      for (let i = 0; i < cactusCount; i++) {
        const spot = pickSpot(5.2, false);
        if (!spot) continue;
        const cactus = createDesertCactus(spot.x, spot.z, Math.random() * Math.PI * 2);
        obstacles.push(cactus);
        chunkGroup.add(cactus.mesh);
      }

      // Custom Desert Sandstone Ruins Archways (1..2 per chunk)
      const ruinCount = dangerLevel >= 3 ? 2 : 1;
      for (let i = 0; i < ruinCount; i++) {
        const spot = pickSpot(7.4, false);
        if (!spot) continue;
        const ruin = createDesertRuins(spot.x, spot.z, Math.random() * Math.PI * 2);
        obstacles.push(ruin);
        chunkGroup.add(ruin.mesh);
      }
    } else if (biome === 'snow') {
      // Custom Snow Frost Crystals (2..4 per chunk)
      const crystalCount = 2 + Math.min(2, Math.floor(dangerLevel / 2));
      for (let i = 0; i < crystalCount; i++) {
        const spot = pickSpot(5.2, false);
        if (!spot) continue;
        const crystal = createFrostCrystal(spot.x, spot.z, Math.random() * Math.PI * 2);
        obstacles.push(crystal);
        chunkGroup.add(crystal.mesh);
      }

      // Custom Snow Ice Archways (1..2 per chunk)
      const archCount = dangerLevel >= 3 ? 2 : 1;
      for (let i = 0; i < archCount; i++) {
        const spot = pickSpot(7.4, false);
        if (!spot) continue;
        const arch = createIceArch(spot.x, spot.z, Math.random() * Math.PI * 2);
        obstacles.push(arch);
        chunkGroup.add(arch.mesh);
      }
    } else if (biome === 'hell') {
      // Harder Lava Castle finale: dense Lava Pillars + Fire Archways!
      const pillarCount = 3 + (dangerLevel >= 3 ? 1 : 0);
      for (let i = 0; i < pillarCount; i++) {
        const spot = pickSpot(5.2, false);
        if (!spot) continue;
        const pillar = createLavaPillar(spot.x, spot.z, Math.random() * Math.PI * 2);
        obstacles.push(pillar);
        chunkGroup.add(pillar.mesh);
      }

      for (let i = 0; i < 2; i++) {
        const spot = pickSpot(7.2, false);
        if (!spot) continue;
        const arch = createFireArch(spot.x, spot.z, Math.random() * Math.PI * 2);
        obstacles.push(arch);
        chunkGroup.add(arch.mesh);
      }
    } else {
      // Fallen giant tree trunks (1..2 per chunk)
      const trunkCount = dangerLevel >= 3 ? 2 : 1;
      for (let i = 0; i < trunkCount; i++) {
        const spot = pickSpot(6.5, false);
        if (!spot) continue;
        const isRamp = Math.random() > 0.45;
        const trunk = createTreeTrunk(isRamp ? 'ramp_trunk' : 'static_trunk', 1, spot.z, 10 + Math.random() * 4);
        placeObstacleAt(trunk, spot.x, spot.z, Math.random() * Math.PI * 2);
        obstacles.push(trunk);
        chunkGroup.add(trunk.mesh);
      }

      // Roaming 3D deer (count scales with dangerLevel)
      const deerCount = Math.min(3, 1 + Math.floor(dangerLevel / 2));
      for (let i = 0; i < deerCount; i++) {
        const spot = pickSpot(5.8, false);
        if (!spot) continue;
        const deer = createDeer('deer_static', 1, 1, spot.z);
        const yaw = Math.random() * Math.PI * 2;
        placeObstacleAt(deer, spot.x, spot.z, yaw);
        const wanderSpeed = 1.6 + Math.random() * 1.4;
        deer.vx = Math.sin(yaw) * wanderSpeed;
        deer.vz = Math.cos(yaw) * wanderSpeed;
        obstacles.push(deer);
        chunkGroup.add(deer.mesh);
      }
    }

    // Pop-up Ground Eruptors bursting out of the ground (extra intense in Lava Castle!)
    const eruptorCount =
      biome === 'hell'
        ? 3
        : Math.min(3, biome === 'desert' ? 2 + (dangerLevel >= 3 ? 1 : 0) : Math.max(1, Math.ceil(dangerLevel * 0.65)));
    for (let i = 0; i < eruptorCount; i++) {
      const spot = pickSpot(5.4, false);
      if (!spot) continue;
      const eruptor = createGroundEruptor(spot.x, spot.z, biome);
      obstacles.push(eruptor);
      chunkGroup.add(eruptor.mesh);
    }

    // Spider Webs (1 at Level 1 -> up to 4 at Level 4+, dense in Lava Castle!)
    const webCount = biome === 'hell' ? 3 + (dangerLevel >= 3 ? 1 : 0) : Math.min(4, Math.max(1, dangerLevel));
    for (let i = 0; i < webCount; i++) {
      const spot = pickSpot(5.4, false);
      if (!spot) continue;
      const centerY = 1.6 + Math.random() * 2.8;
      const web = createSpiderWeb(spot.x, centerY, spot.z, Math.random() * Math.PI * 2);
      obstacles.push(web);
      chunkGroup.add(web.mesh);
    }

    // Aerial Predator Birds circling in the sky (1..2 at Level 1-2 -> up to 3 in Hell / Level 3+!)
    const birdCount =
      biome === 'hell'
        ? Math.min(3, 2 + (dangerLevel >= 3 ? 1 : 0))
        : Math.min(3, 1 + Math.floor(dangerLevel / 2));
    for (let i = 0; i < birdCount; i++) {
      const spot = pickSpot(5.0, false);
      if (!spot) continue;
      const alt = 2.8 + Math.random() * 4.0;
      const bird = createPredatorBird(spot.x, alt, spot.z, biome);
      obstacles.push(bird);
      chunkGroup.add(bird.mesh);
    }

    // Level 2+: Bramble Traps & Toxic Spore Traps (grow in count with dangerLevel)
    if (dangerLevel >= 2) {
      const trapCount = Math.min(3, dangerLevel - 1);
      for (let i = 0; i < trapCount; i++) {
        const spot = pickSpot(5.5, false);
        if (!spot) continue;
        const trap =
          Math.random() > 0.5
            ? createBrambleTrap(spot.x, spot.z, Math.random() * Math.PI * 2)
            : createSporeTrap(spot.x, spot.z, Math.random() * Math.PI * 2);
        obstacles.push(trap);
        chunkGroup.add(trap.mesh);
      }
    }

    // Harder 3D forest/castle obstacles: Stacked Trunks, Swinging Log, Thorn Gate
    const hardCount = biome === 'hell' ? 2 + (dangerLevel >= 3 ? 1 : 0) : Math.min(3, Math.max(1, Math.ceil(dangerLevel * 0.75)));
    for (let i = 0; i < hardCount; i++) {
      const spot = pickSpot(7.2, false);
      if (!spot) continue;
      const roll = Math.random();
      let hardObs: GameObstacle;
      if (roll < 0.34) hardObs = createStackedTrunks(spot.x, spot.z, Math.random() * Math.PI * 2);
      else if (roll < 0.67) hardObs = createSwingingLog(spot.x, spot.z, Math.random() * Math.PI * 2);
      else hardObs = createThornGate(spot.x, spot.z, Math.random() * Math.PI * 2);
      obstacles.push(hardObs);
      chunkGroup.add(hardObs.mesh);
    }

    // Level 3+: Rolling Trunks rolling across clearings!
    if (dangerLevel >= 3 && Math.random() > 0.35) {
      const spot = pickSpot(6.5, false);
      if (spot) {
        const dir = Math.random() * Math.PI * 2;
        const rolling = createTreeTrunk('moving_trunk', 1, spot.z, 9.5);
        placeObstacleAt(rolling, spot.x, spot.z, dir);
        rolling.vx = Math.sin(dir) * 8.5;
        rolling.vz = Math.cos(dir) * 8.5;
        obstacles.push(rolling);
        chunkGroup.add(rolling.mesh);
      }
    }

    // --- Biome-specific Currency Collectibles (unified wallet!) ---
    const isFarm = this.gameMode === 'farm';
    const currencyKind = BIOME_THEMES[biome].currencyKind;
    const pollenTrails = isFarm ? 4 + (Math.random() > 0.45 ? 1 : 0) : 2 + (Math.random() > 0.5 ? 1 : 0);
    for (let t = 0; t < pollenTrails; t++) {
      const anchor = pickSpot(4.0, true);
      if (!anchor) continue;
      const angle = Math.random() * Math.PI * 2;
      const count = isFarm ? 5 + Math.floor(Math.random() * 2) : 3 + Math.floor(Math.random() * 2);
      const baseAlt = 1.4 + Math.random() * 2.2;
      for (let p = 0; p < count; p++) {
        const px = anchor.x + Math.cos(angle) * p * 2.8;
        const pz = anchor.z + Math.sin(angle) * p * 2.8;
        const py = baseAlt + Math.sin(p * 0.9) * 0.5;
        const orb = createCollectible(currencyKind, 1, py, pz, px);
        collectibles.push(orb);
        chunkGroup.add(orb.mesh);
      }
    }

    // Mega Currency Crystal (rich Farm Mode jackpot!)
    if (isFarm && Math.random() < 0.75) {
      const spot = pickSpot(4.2, false);
      if (spot) {
        const mega = createCollectible('mega_currency', 1, 1.8 + Math.random() * 1.9, spot.z, spot.x);
        collectibles.push(mega);
        chunkGroup.add(mega.mesh);
      }
    }

    // Frequent Speed Flasks (~65% story / 70% farm)
    if (Math.random() < (isFarm ? 0.7 : 0.65)) {
      const spot = pickSpot(4.2, false);
      if (spot) {
        const flask = createCollectible('speed_flask', 1, 1.5 + Math.random() * 2.4, spot.z, spot.x);
        collectibles.push(flask);
        chunkGroup.add(flask.mesh);
      }
    }

    // Fiole d'Immortalité 10s (~38% of chunks)
    if (Math.random() < 0.38) {
      const spot = pickSpot(4.4, false);
      if (spot) {
        const imm = createCollectible('immortality_flask', 1, 1.6 + Math.random() * 2.2, spot.z, spot.x);
        collectibles.push(imm);
        chunkGroup.add(imm.mesh);
      }
    }

    // Fiole Aimant 10s (higher in farm mode!) or Bouclier Luciole
    if (Math.random() < (isFarm ? 0.65 : 0.48)) {
      const spot = pickSpot(4.2, false);
      if (spot) {
        const kind: CollectibleKind = Math.random() < (isFarm ? 0.78 : 0.62) ? 'magnet' : 'shield';
        const bonus = createCollectible(kind, 1, 1.5 + Math.random() * 2.2, spot.z, spot.x);
        collectibles.push(bonus);
        chunkGroup.add(bonus.mesh);
      }
    }

    this.group.add(chunkGroup);
    return {
      cx,
      cz,
      group: chunkGroup,
      trees,
      obstacles,
      collectibles,
    };
  }

  public spawnArtifactAt(
    kind: 'artifact_key' | 'artifact_medallion',
    x: number,
    y: number,
    z: number,
    medallionIndex = 0
  ): GameCollectible {
    const art = createCollectible(kind, 1, y, z, x, medallionIndex);
    this.dynamicCollectibles.push(art);
    this.dynamicGroup.add(art.mesh);
    return art;
  }

  public spawnArtifactAhead(
    kind: 'artifact_key' | 'artifact_medallion',
    playerX: number,
    playerZ: number,
    yaw: number,
    medallionIndex = 0
  ): GameCollectible {
    const dist = 115 + Math.random() * 25;
    const spread = (Math.random() - 0.5) * 28;
    const fwdX = -Math.sin(yaw);
    const fwdZ = -Math.cos(yaw);
    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);
    const ax = playerX + fwdX * dist + rightX * spread;
    const az = playerZ + fwdZ * dist + rightZ * spread;
    const ay = 2.4 + Math.random() * 1.4;

    const art = createCollectible(kind, 1, ay, az, ax, medallionIndex);
    this.dynamicCollectibles.push(art);
    this.dynamicGroup.add(art.mesh);
    return art;
  }

  public spawnAmbushTrapAhead(
    playerX: number,
    playerY: number,
    playerZ: number,
    yaw: number,
    dangerLevel: number
  ): void {
    const dist = 42 + Math.random() * 14;
    const spread = (Math.random() - 0.5) * 14;
    const fwdX = -Math.sin(yaw);
    const fwdZ = -Math.cos(yaw);
    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);

    const tx = playerX + fwdX * dist + rightX * spread;
    const tz = playerZ + fwdZ * dist + rightZ * spread;

    const pick = Math.random();
    let trap: GameObstacle;
    if (pick < 0.24) {
      const centerY = THREE.MathUtils.clamp(playerY + (Math.random() - 0.5) * 1.6, 1.6, 4.8);
      trap = createSpiderWeb(tx, centerY, tz, yaw + (Math.random() - 0.5) * 0.6);
    } else if (pick < 0.42) {
      const alt = THREE.MathUtils.clamp(playerY + (Math.random() - 0.5) * 1.8, 2.8, 6.8);
      trap = createPredatorBird(tx, alt, tz, this.currentBiome);
    } else if (pick < 0.56) {
      trap = createSporeTrap(tx, tz, Math.random() * Math.PI * 2);
    } else if (pick < 0.69) {
      trap = createThornGate(tx, tz, yaw);
    } else if (pick < 0.8) {
      trap = createSwingingLog(tx, tz, yaw);
    } else if (pick < 0.9) {
      trap = createStackedTrunks(tx, tz, yaw);
    } else if (dangerLevel >= 3) {
      trap = createTreeTrunk('moving_trunk', 1, tz, 9.5);
      placeObstacleAt(trap, tx, tz, yaw);
      trap.vx = -fwdX * 9.5;
      trap.vz = -fwdZ * 9.5;
    } else {
      trap = createBrambleTrap(tx, tz, yaw + Math.random() * 0.6);
    }

    this.dynamicObstacles.push(trap);
    this.dynamicGroup.add(trap.mesh);

    // Trim far-away ambush traps
    if (this.dynamicObstacles.length > 18) {
      const oldest = this.dynamicObstacles.shift();
      if (oldest) this.dynamicGroup.remove(oldest.mesh);
    }
  }

  public update(
    dt: number,
    playerX: number,
    playerZ: number,
    dangerLevel: number,
    onGroundErupt?: (x: number, z: number, biome: BiomeId) => void,
    onBirdSwoop?: () => void
  ): void {
    this.elapsed += dt;

    // Keep sky, sun & clouds centered around player for infinite open world
    this.skyGroup.position.set(playerX, 0, playerZ);
    for (let i = 0; i < this.clouds.length; i++) {
      this.clouds[i].position.x += dt * (0.9 + (i % 3) * 0.35);
      if (this.clouds[i].position.x > 120) this.clouds[i].position.x = -120;
    }

    // Stream 5x5 chunks around the player
    const centerCx = Math.round(playerX / WORLD.CHUNK_SIZE);
    const centerCz = Math.round(playerZ / WORLD.CHUNK_SIZE);

    if (centerCx !== this.lastCenterCx || centerCz !== this.lastCenterCz) {
      this.lastCenterCx = centerCx;
      this.lastCenterCz = centerCz;
      const r = WORLD.VIEW_CHUNKS_RADIUS;
      const needed = new Set<string>();

      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          const cx = centerCx + dx;
          const cz = centerCz + dz;
          const key = `${cx},${cz}`;
          needed.add(key);
          if (!this.chunks.has(key)) {
            this.chunks.set(key, this.generateChunk(cx, cz, dangerLevel));
          }
        }
      }

      for (const [key, chunk] of this.chunks.entries()) {
        if (!needed.has(key)) {
          this.group.remove(chunk.group);
          this.chunks.delete(key);
        }
      }
    }

    // Animate sunlit golden motes wrapping seamlessly around the fly
    const posAttr = this.sunMotes.geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    const count = arr.length / 3;
    for (let i = 0; i < count; i++) {
      const idx = i * 3;
      const phase = this.motePhases[i];
      arr[idx] = playerX + this.moteOffsets[idx] + Math.sin(this.elapsed * 0.9 + phase) * 1.4;
      arr[idx + 1] = this.moteOffsets[idx + 1] + Math.cos(this.elapsed * 1.2 + phase) * 0.8;
      arr[idx + 2] = playerZ + this.moteOffsets[idx + 2] + Math.sin(this.elapsed * 0.7 + phase) * 1.4;
    }
    posAttr.needsUpdate = true;

    // Animate obstacles across active chunks + dynamic traps
    const animateObs = (o: GameObstacle): void => {
      if (o.consumed) return;
      if (o.kind === 'spore_trap' && o.pulseMesh) {
        const s = 0.9 + Math.sin(this.elapsed * 3.0 + o.id) * 0.14;
        o.pulseMesh.scale.setScalar(s);
      } else if (o.kind === 'ground_eruptor' && o.eruptMesh) {
        const dist = Math.hypot(o.x - playerX, o.z - playerZ);
        if (o.eruptState === 'idle' && dist < 34) {
          o.eruptState = 'warning';
          o.eruptWarningTimer = 0.36;
        } else if (o.eruptState === 'warning') {
          if (o.eruptRing) {
            const p = 1 + Math.sin(this.elapsed * 26) * 0.18;
            o.eruptRing.scale.setScalar(p);
          }
          o.eruptWarningTimer = (o.eruptWarningTimer ?? 0) - dt;
          if (o.eruptWarningTimer <= 0) {
            o.eruptState = 'erupted';
            onGroundErupt?.(o.x, o.z, o.eruptBiome ?? this.currentBiome);
          }
        } else if (o.eruptState === 'erupted' && (o.eruptProgress ?? 0) < 1) {
          const next = Math.min(1, (o.eruptProgress ?? 0) + dt * 3.8);
          o.eruptProgress = next;
          // Crisp fast pop-up ease-out
          const eased = 1 - Math.pow(1 - next, 3);
          o.eruptMesh.position.y = THREE.MathUtils.lerp(-4.8, 0, eased);
        }
      } else if (o.kind === 'swinging_log' && o.swingPivot) {
        o.swingPivot.rotation.z =
          Math.sin(this.elapsed * 2.1 + (o.swingPhase ?? 0)) * (o.swingAmplitude ?? 0.72);
      } else if (o.kind === 'deer_static') {
        if (o.deerHead) o.deerHead.rotation.y = Math.sin(this.elapsed * 1.6 + o.id) * 0.22;
        if (o.vx !== undefined && o.vz !== undefined) {
          o.x += o.vx * dt;
          o.z += o.vz * dt;
          o.mesh.position.x = o.x;
          o.mesh.position.z = o.z;
          if (o.deerLegs) {
            o.deerLegs.forEach((leg, i) => {
              leg.rotation.x = Math.sin(this.elapsed * 6.5 + i * Math.PI) * 0.26;
            });
          }
          // Softly turn roaming deer back if drifting far from player
          if (Math.hypot(o.x - playerX, o.z - playerZ) > 95) {
            o.vx = -o.vx;
            o.vz = -o.vz;
            o.mesh.rotation.y += Math.PI;
          }
        }
      } else if (o.kind === 'moving_trunk') {
        if (o.rollingChild) {
          o.rollingChild.rotation.y += dt * 4.2;
        }
        if (o.vx !== undefined && o.vz !== undefined) {
          o.x += o.vx * dt;
          o.z += o.vz * dt;
          o.mesh.position.x = o.x;
          o.mesh.position.z = o.z;
        }
      } else if (o.kind === 'predator_bird') {
        const speed = 0.92 + (o.id % 3) * 0.14;
        const angle = (o.birdOrbitAngle ?? 0) + dt * speed;
        o.birdOrbitAngle = angle;
        const radius = o.birdOrbitRadius ?? 9.5;
        const ax = o.birdAnchorX ?? o.x;
        const az = o.birdAnchorZ ?? o.z;
        const baseY = o.birdBaseY ?? o.centerY;

        const nx = ax + Math.cos(angle) * radius;
        const nz = az + Math.sin(angle) * radius;
        const tx = -Math.sin(angle);
        const tz = Math.cos(angle);
        const dist = Math.hypot(nx - playerX, nz - playerZ);

        if (dist < 30 && !o.birdSwoopDone) {
          o.birdSwoopDone = true;
          onBirdSwoop?.();
        } else if (dist > 44 && o.birdSwoopDone) {
          o.birdSwoopDone = false;
        }

        const swoopOffset = dist < 28 ? -1.1 * (1 - dist / 28) : 0;
        const targetY = Math.max(2.0, baseY + swoopOffset + Math.sin(this.elapsed * 2.2 + o.id) * 0.35);
        const ny = THREE.MathUtils.lerp(o.mesh.position.y, targetY, Math.min(1, dt * 4));

        o.x = nx;
        o.z = nz;
        o.centerY = ny;
        o.rotY = Math.atan2(tx, tz);
        o.mesh.position.set(nx, ny, nz);
        o.mesh.rotation.y = o.rotY;
        o.mesh.rotation.z = -0.34;
        o.mesh.rotation.x = dist < 28 ? 0.14 : 0;

        if (o.birdWings) {
          const flap = Math.sin(this.elapsed * 9.5 + o.id) * 0.58;
          o.birdWings[0].rotation.z = -flap;
          o.birdWings[1].rotation.z = flap;
        }
      }
    };

    for (const chunk of this.chunks.values()) {
      for (const o of chunk.obstacles) animateObs(o);
      for (const c of chunk.collectibles) {
        if (c.collected) continue;
        const rotSpeed =
          c.kind === 'speed_flask' || c.kind === 'immortality_flask' || c.kind === 'magnet'
            ? 2.6
            : 1.8;
        c.mesh.rotation.y += dt * rotSpeed;
        c.mesh.position.y = c.y + Math.sin(this.elapsed * 3.0 + c.phase) * 0.16;
      }
    }
    for (const o of this.dynamicObstacles) animateObs(o);
    for (const c of this.dynamicCollectibles) {
      if (c.collected) continue;
      c.mesh.rotation.y += dt * 2.2;
      c.mesh.position.y = c.y + Math.sin(this.elapsed * 3.0 + c.phase) * 0.22;
    }
  }

  public getActiveObstacles(): GameObstacle[] {
    const out: GameObstacle[] = [];
    for (const chunk of this.chunks.values()) {
      for (const o of chunk.obstacles) {
        if (!o.consumed) out.push(o);
      }
    }
    for (const o of this.dynamicObstacles) {
      if (!o.consumed) out.push(o);
    }
    return out;
  }

  public getActiveCollectibles(): GameCollectible[] {
    const out: GameCollectible[] = [];
    for (const chunk of this.chunks.values()) {
      for (const c of chunk.collectibles) {
        if (!c.collected) out.push(c);
      }
    }
    for (const c of this.dynamicCollectibles) {
      if (!c.collected) out.push(c);
    }
    return out;
  }

  public getActiveTrees(): WorldTree[] {
    const out: WorldTree[] = [];
    for (const chunk of this.chunks.values()) {
      for (const t of chunk.trees) out.push(t);
    }
    return out;
  }

  public removeObstacle(obs: GameObstacle): void {
    obs.consumed = true;
    obs.mesh.visible = false;
    obs.mesh.parent?.remove(obs.mesh);
  }

  public removeCollectible(col: GameCollectible): void {
    col.collected = true;
    col.mesh.visible = false;
    col.mesh.parent?.remove(col.mesh);
  }
}
