import * as THREE from 'three';
import { DIMENSIONS, LANE_X, LaneIndex } from '../constants';
import { getTextures } from '../textures';
import type { BiomeId } from '../types';

export type ObstacleKind =
  | 'static_trunk'
  | 'ramp_trunk'
  | 'moving_trunk'
  | 'low_branch'
  | 'high_branch'
  | 'deer_static'
  | 'deer_crossing'
  | 'spider_web'
  | 'bramble_trap'
  | 'spore_trap'
  | 'stacked_trunks'
  | 'swinging_log'
  | 'thorn_gate'
  | 'desert_cactus'
  | 'desert_ruins'
  | 'snow_ice_arch'
  | 'snow_crystal'
  | 'hell_lava_pillar'
  | 'hell_fire_arch'
  | 'ground_eruptor'
  | 'predator_bird'
  | 'tree';

export interface GameObstacle {
  id: number;
  kind: ObstacleKind;
  mesh: THREE.Group;
  lane: LaneIndex;
  targetLane: LaneIndex;
  x: number;
  z: number;
  rotY: number;
  radius: number;
  height: number;
  centerY: number;
  length: number;
  width?: number;
  speedOffset: number; // > 0 for moving trunks moving faster toward player
  hasRamp: boolean;
  topSurfaceY: number; // > 0 if player can stand/fly atop this obstacle
  crossingStarted: boolean;
  crossingProgress: number;
  startX: number;
  targetX: number;
  nearMissAwarded: boolean;
  vx?: number;
  vz?: number;
  rollingChild?: THREE.Object3D;
  deerLegs?: THREE.Group[];
  deerHead?: THREE.Group;
  warningMesh?: THREE.Mesh;
  pulseMesh?: THREE.Mesh;
  swingPivot?: THREE.Group;
  swingPhase?: number;
  swingAmplitude?: number;
  swingArmLength?: number;
  swingPivotY?: number;
  gateGapY?: number;
  gateGapRadius?: number;
  bonusAwarded?: boolean;
  eruptMesh?: THREE.Group;
  eruptRing?: THREE.Mesh;
  eruptProgress?: number;
  eruptState?: 'idle' | 'warning' | 'erupted';
  eruptWarningTimer?: number;
  eruptBiome?: 'forest' | 'desert' | 'snow' | 'autumn_glade' | 'hell';
  birdWings?: [THREE.Group, THREE.Group];
  birdOrbitAngle?: number;
  birdOrbitRadius?: number;
  birdAnchorX?: number;
  birdAnchorZ?: number;
  birdBaseY?: number;
  birdSwoopDone?: boolean;
  consumed?: boolean;
}

export type CollectibleKind =
  | 'pollen'
  | 'sand_grain'
  | 'snowflake_coin'
  | 'acorn_gold'
  | 'ember_gem'
  | 'mega_currency'
  | 'magnet'
  | 'shield'
  | 'speed_flask'
  | 'immortality_flask'
  | 'artifact_key'
  | 'artifact_medallion';

export function isCurrencyKind(kind: CollectibleKind): boolean {
  return (
    kind === 'pollen' ||
    kind === 'sand_grain' ||
    kind === 'snowflake_coin' ||
    kind === 'acorn_gold' ||
    kind === 'ember_gem' ||
    kind === 'mega_currency'
  );
}

export interface GameCollectible {
  id: number;
  kind: CollectibleKind;
  mesh: THREE.Group;
  lane: LaneIndex;
  x: number;
  y: number;
  z: number;
  collected: boolean;
  phase: number;
}

let nextEntityId = 1;

// Shared materials
class AssetMaterials {
  bark: THREE.MeshStandardMaterial;
  woodEnd: THREE.MeshStandardMaterial;
  moss: THREE.MeshStandardMaterial;
  glowMoss: THREE.MeshStandardMaterial;
  shelfFungi: THREE.MeshStandardMaterial;
  vine: THREE.MeshStandardMaterial;
  deerCoat: THREE.MeshStandardMaterial;
  deerBelly: THREE.MeshStandardMaterial;
  deerAntler: THREE.MeshStandardMaterial;
  deerEye: THREE.MeshStandardMaterial;
  deerHoof: THREE.MeshStandardMaterial;
  pollenCore: THREE.MeshStandardMaterial;
  pollenGlow: THREE.MeshBasicMaterial;
  magnetMat: THREE.MeshStandardMaterial;
  shieldMat: THREE.MeshStandardMaterial;
  speedFlaskGlass: THREE.MeshPhysicalMaterial;
  speedFlaskLiquid: THREE.MeshStandardMaterial;
  speedFlaskCork: THREE.MeshStandardMaterial;
  webSilk: THREE.MeshStandardMaterial;
  webDew: THREE.MeshBasicMaterial;
  brambleWood: THREE.MeshStandardMaterial;
  brambleThorn: THREE.MeshStandardMaterial;
  sporeCap: THREE.MeshStandardMaterial;
  sporeCloud: THREE.MeshBasicMaterial;

  constructor() {
    const tex = getTextures();
    this.bark = new THREE.MeshStandardMaterial({
      map: tex.bark,
      roughness: 0.88,
      metalness: 0.03,
      color: 0xb08a6b,
    });
    this.woodEnd = new THREE.MeshStandardMaterial({
      map: tex.woodEnd,
      roughness: 0.82,
      color: 0xd6a97b,
    });
    this.moss = new THREE.MeshStandardMaterial({
      map: tex.moss,
      roughness: 0.9,
      color: 0x62b85c,
    });
    this.glowMoss = new THREE.MeshStandardMaterial({
      color: 0x76f5a3,
      emissive: 0x2eb865,
      emissiveIntensity: 0.72,
      roughness: 0.5,
    });
    this.shelfFungi = new THREE.MeshStandardMaterial({
      color: 0xe6b974,
      emissive: 0x5c3810,
      emissiveIntensity: 0.35,
      roughness: 0.65,
    });
    this.vine = new THREE.MeshStandardMaterial({
      color: 0x275e33,
      emissive: 0x0f3218,
      emissiveIntensity: 0.4,
      roughness: 0.8,
    });
    this.deerCoat = new THREE.MeshStandardMaterial({
      color: 0x8a5a3a,
      emissive: 0x241309,
      emissiveIntensity: 0.25,
      roughness: 0.82,
    });
    this.deerBelly = new THREE.MeshStandardMaterial({
      color: 0xd9c2a3,
      roughness: 0.85,
    });
    this.deerAntler = new THREE.MeshStandardMaterial({
      color: 0xd8cdb8,
      emissive: 0x3b352a,
      emissiveIntensity: 0.35,
      roughness: 0.65,
    });
    this.deerEye = new THREE.MeshStandardMaterial({
      color: 0xffeb99,
      emissive: 0xffc84d,
      emissiveIntensity: 1.6,
      roughness: 0.15,
    });
    this.deerHoof = new THREE.MeshStandardMaterial({
      color: 0x1d1612,
      roughness: 0.6,
    });
    this.pollenCore = new THREE.MeshStandardMaterial({
      color: 0xffe46b,
      emissive: 0xffae19,
      emissiveIntensity: 1.35,
      roughness: 0.22,
      metalness: 0.2,
    });
    this.pollenGlow = new THREE.MeshBasicMaterial({
      color: 0xffe178,
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.magnetMat = new THREE.MeshStandardMaterial({
      color: 0xb185ff,
      emissive: 0x6d35ff,
      emissiveIntensity: 1.4,
      roughness: 0.2,
      metalness: 0.4,
    });
    this.shieldMat = new THREE.MeshStandardMaterial({
      color: 0x6effb7,
      emissive: 0x1ec978,
      emissiveIntensity: 1.4,
      roughness: 0.2,
      metalness: 0.3,
    });
    this.speedFlaskGlass = new THREE.MeshPhysicalMaterial({
      color: 0xe6ffff,
      transparent: true,
      opacity: 0.38,
      roughness: 0.08,
      metalness: 0.1,
      depthWrite: false,
    });
    this.speedFlaskLiquid = new THREE.MeshStandardMaterial({
      color: 0x3ef7ff,
      emissive: 0x00d9ff,
      emissiveIntensity: 1.8,
      roughness: 0.15,
      metalness: 0.2,
    });
    this.speedFlaskCork = new THREE.MeshStandardMaterial({
      color: 0x9b6b43,
      roughness: 0.9,
    });
    this.webSilk = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xdff6ff,
      emissiveIntensity: 0.75,
      roughness: 0.2,
    });
    this.webDew = new THREE.MeshBasicMaterial({
      color: 0xc8f7ff,
      transparent: true,
      opacity: 0.85,
    });
    this.brambleWood = new THREE.MeshStandardMaterial({
      color: 0x5c1f30,
      emissive: 0x2b0a14,
      emissiveIntensity: 0.35,
      roughness: 0.82,
    });
    this.brambleThorn = new THREE.MeshStandardMaterial({
      color: 0xff6b7a,
      emissive: 0x9e1b30,
      emissiveIntensity: 0.55,
      roughness: 0.4,
    });
    this.sporeCap = new THREE.MeshStandardMaterial({
      color: 0xc24bff,
      emissive: 0x7b1fa2,
      emissiveIntensity: 0.9,
      roughness: 0.38,
    });
    this.sporeCloud = new THREE.MeshBasicMaterial({
      color: 0xb6ff4d,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    });
  }
}

let sharedMats: AssetMaterials | null = null;
function mats(): AssetMaterials {
  if (!sharedMats) sharedMats = new AssetMaterials();
  return sharedMats;
}

/**
 * Giant Fallen Tree Trunk (Subway Train equivalent!)
 */
export function createTreeTrunk(
  kind: 'static_trunk' | 'ramp_trunk' | 'moving_trunk',
  lane: LaneIndex,
  z: number,
  length: number
): GameObstacle {
  const m = mats();
  const group = new THREE.Group();
  const x = LANE_X[lane];
  group.position.set(x, 0, z);

  const radius = DIMENSIONS.TRUNK_RADIUS;
  const logHolder = new THREE.Group();
  logHolder.position.y = radius;
  group.add(logHolder);

  // Main giant tree trunk cylinder oriented along Z axis (like a subway train car!)
  const bodyGeo = new THREE.CylinderGeometry(radius * 0.96, radius * 1.02, length, 14, 1, false);
  const logMaterials = [m.bark, m.woodEnd, m.woodEnd];
  const trunkMesh = new THREE.Mesh(bodyGeo, logMaterials);
  trunkMesh.rotation.x = Math.PI / 2;
  trunkMesh.castShadow = true;
  trunkMesh.receiveShadow = true;
  logHolder.add(trunkMesh);

  // Lush moss carpet strip along the top of the trunk (clear visual runway!)
  const mossStrip = new THREE.Mesh(
    new THREE.BoxGeometry(radius * 1.15, 0.14, length * 0.94),
    kind === 'moving_trunk' ? m.glowMoss : m.moss
  );
  mossStrip.position.y = radius * 0.95;
  logHolder.add(mossStrip);

  // Decorative bark knots & glowing bracket fungi along the sides
  const fungiCount = Math.max(2, Math.floor(length / 4.2));
  for (let i = 0; i < fungiCount; i++) {
    const fz = -length * 0.4 + (i + 0.5) * (length * 0.8 / fungiCount);
    const side = i % 2 === 0 ? 1 : -1;
    const fungi = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.14, 0.09, 8), m.shelfFungi);
    fungi.position.set(side * (radius * 0.96), 0.15 + (i % 3) * 0.18, fz);
    fungi.rotation.z = side * 0.25;
    logHolder.add(fungi);
  }

  // If moving_trunk (oncoming hurtling hollow log!), add glowing amber front rim warning!
  if (kind === 'moving_trunk') {
    const frontWarning = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.82, 0.09, 8, 18),
      new THREE.MeshStandardMaterial({
        color: 0xffb347,
        emissive: 0xff7b1c,
        emissiveIntensity: 1.5,
      })
    );
    frontWarning.position.z = length / 2 + 0.04;
    logHolder.add(frontWarning);

    // Dark hollow center recess at front
    const hollow = new THREE.Mesh(
      new THREE.CircleGeometry(radius * 0.65, 14),
      new THREE.MeshBasicMaterial({ color: 0x0b0705 })
    );
    hollow.position.z = length / 2 + 0.05;
    logHolder.add(hollow);
  }

  // If ramp_trunk, attach a clearly readable mossy bark ramp at the front (+Z side facing player!)
  let hasRamp = false;
  if (kind === 'ramp_trunk') {
    hasRamp = true;
    const rampLen = DIMENSIONS.RAMP_LENGTH;
    const rampH = DIMENSIONS.TRUNK_TOP_SURFACE;
    const rampShape = new THREE.Shape();
    rampShape.moveTo(0, 0);
    rampShape.lineTo(rampLen, 0);
    rampShape.lineTo(0, rampH);
    rampShape.closePath();

    const extrudeGeo = new THREE.ExtrudeGeometry(rampShape, {
      depth: radius * 1.65,
      bevelEnabled: false,
    });
    extrudeGeo.center();
    const rampMesh = new THREE.Mesh(extrudeGeo, m.bark);
    // Rotate so slope rises from +Z (ground) up to -Z (trunk top)
    rampMesh.rotation.y = -Math.PI / 2;
    rampMesh.position.set(0, rampH / 2, length / 2 + rampLen / 2 - 0.15);
    rampMesh.castShadow = true;
    rampMesh.receiveShadow = true;
    group.add(rampMesh);

    // Glowing green moss guide chevrons up the ramp so player instantly knows it's climbable!
    const slopeAngle = Math.atan2(rampH, rampLen);
    const slopeHyp = Math.hypot(rampH, rampLen);
    const mossRampTop = new THREE.Mesh(
      new THREE.BoxGeometry(radius * 1.28, 0.1, slopeHyp * 0.96),
      m.glowMoss
    );
    mossRampTop.position.set(0, rampH * 0.5 + 0.06, length / 2 + rampLen / 2 - 0.15);
    mossRampTop.rotation.x = slopeAngle;
    group.add(mossRampTop);
  }

  return {
    id: nextEntityId++,
    kind,
    mesh: group,
    lane,
    targetLane: lane,
    x,
    z,
    rotY: 0,
    radius: DIMENSIONS.TRUNK_RADIUS + 0.5,
    height: DIMENSIONS.TRUNK_TOP_SURFACE,
    centerY: DIMENSIONS.TRUNK_RADIUS,
    length,
    speedOffset: kind === 'moving_trunk' ? 13.5 : 0,
    hasRamp,
    topSurfaceY: DIMENSIONS.TRUNK_TOP_SURFACE,
    crossingStarted: false,
    crossingProgress: 0,
    startX: x,
    targetX: x,
    nearMissAwarded: false,
    rollingChild: kind === 'moving_trunk' ? trunkMesh : undefined,
  };
}

/**
 * Low fallen mossy branch / root — JUMP OVER!
 */
export function createLowBranch(lane: LaneIndex, z: number): GameObstacle {
  const m = mats();
  const group = new THREE.Group();
  const x = LANE_X[lane];
  group.position.set(x, 0, z);

  // Horizontal gnarled log across the lane
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 2.7, 10), m.bark);
  bar.rotation.z = Math.PI / 2;
  bar.position.y = 0.62;
  bar.castShadow = true;
  group.add(bar);

  // Glowing moss highlight along top edge so jump timing is crystal clear
  const mossTop = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.12, 0.35), m.glowMoss);
  mossTop.position.y = 0.95;
  group.add(mossTop);

  // Side root supports
  for (const side of [-1, 1]) {
    const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 0.85, 7), m.bark);
    stump.position.set(side * 1.15, 0.42, 0);
    group.add(stump);
  }

  return {
    id: nextEntityId++,
    kind: 'low_branch',
    mesh: group,
    lane,
    targetLane: lane,
    x,
    z,
    rotY: 0,
    radius: 1.35,
    height: DIMENSIONS.LOW_BRANCH_HEIGHT,
    centerY: 0.62,
    length: 1.1,
    speedOffset: 0,
    hasRamp: false,
    topSurfaceY: 0,
    crossingStarted: false,
    crossingProgress: 0,
    startX: x,
    targetX: x,
    nearMissAwarded: false,
  };
}

/**
 * High overarching thorny/mossy branch — DIVE / DUCK UNDER!
 */
export function createHighBranch(lane: LaneIndex, z: number): GameObstacle {
  const m = mats();
  const group = new THREE.Group();
  const x = LANE_X[lane];
  group.position.set(x, 0, z);

  // Two side vertical dark tree posts framing the duck-under gate
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 3.0, 7), m.bark);
    post.position.set(side * 1.25, 1.5, 0);
    post.castShadow = true;
    group.add(post);
  }

  // Thick horizontal overhead bough (bottom sits at ~1.35 so diving fly zips right under!)
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 2.9, 10), m.bark);
  beam.rotation.z = Math.PI / 2;
  beam.position.y = 2.05;
  beam.castShadow = true;
  group.add(beam);

  // Hanging thorny vines / leaves with pale glow dots on the beam
  for (let i = -2; i <= 2; i++) {
    const vine = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.72, 5), m.vine);
    vine.rotation.x = Math.PI;
    vine.position.set(i * 0.45, 1.62, 0.2);
    group.add(vine);
  }

  // Amber/teal warning mushrooms along the crossbeam so player spots duck-under gates early
  const marker = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 0.16), m.shelfFungi);
  marker.position.set(0, 1.72, 0.42);
  group.add(marker);

  return {
    id: nextEntityId++,
    kind: 'high_branch',
    mesh: group,
    lane,
    targetLane: lane,
    x,
    z,
    rotY: 0,
    radius: 1.5,
    height: 2.6,
    centerY: 2.05,
    length: 1.2,
    speedOffset: 0,
    hasRamp: false,
    topSurfaceY: 0,
    crossingStarted: false,
    crossingProgress: 0,
    startX: x,
    targetX: x,
    nearMissAwarded: false,
  };
}

/**
 * Forest Deer / Stag (Cerf à esquiver!)
 */
export function createDeer(
  kind: 'deer_static' | 'deer_crossing',
  lane: LaneIndex,
  targetLane: LaneIndex,
  z: number
): GameObstacle {
  const m = mats();
  const group = new THREE.Group();
  const x = LANE_X[lane];
  group.position.set(x, 0, z);

  const deerRoot = new THREE.Group();
  // Face slightly angled toward the player / or toward crossing direction
  if (kind === 'deer_crossing') {
    deerRoot.rotation.y = targetLane > lane ? Math.PI / 2 : -Math.PI / 2;
  } else {
    // Facing slightly toward the player so majestic antlers & glowing eyes are immediately recognizable
    deerRoot.rotation.y = (Math.random() > 0.5 ? 1 : -1) * 0.32;
  }
  group.add(deerRoot);

  // Graceful torso
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.95, 8, 12), m.deerCoat);
  torso.rotation.x = Math.PI / 2;
  torso.position.set(0, 1.28, 0);
  torso.castShadow = true;
  deerRoot.add(torso);

  // Pale underside belly
  const belly = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.78, 6, 10), m.deerBelly);
  belly.rotation.x = Math.PI / 2;
  belly.position.set(0, 1.16, 0);
  deerRoot.add(belly);

  // Cute white deer tail
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.34, 6), m.deerBelly);
  tail.position.set(0, 1.44, -0.78);
  tail.rotation.x = -0.7;
  deerRoot.add(tail);

  // 4 slender articulated legs
  const legGeo = new THREE.CylinderGeometry(0.085, 0.06, 1.08, 7);
  const hoofGeo = new THREE.CylinderGeometry(0.075, 0.09, 0.14, 6);
  const legCoords: [number, number][] = [
    [-0.24, 0.48],
    [0.24, 0.48],
    [-0.24, -0.48],
    [0.24, -0.48],
  ];
  const deerLegs: THREE.Group[] = [];
  for (const [lx, lz] of legCoords) {
    const legPivot = new THREE.Group();
    legPivot.position.set(lx, 1.12, lz);
    const legMesh = new THREE.Mesh(legGeo, m.deerCoat);
    legMesh.position.y = -0.52;
    legMesh.castShadow = true;
    legPivot.add(legMesh);

    const hoof = new THREE.Mesh(hoofGeo, m.deerHoof);
    hoof.position.y = -1.06;
    legPivot.add(hoof);

    deerRoot.add(legPivot);
    deerLegs.push(legPivot);
  }

  // Proud neck & head group (faces +Z in deerRoot local space)
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.48, 0.56);
  deerRoot.add(headPivot);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.72, 8), m.deerCoat);
  neck.position.set(0, 0.32, 0.12);
  neck.rotation.x = 0.28;
  neck.castShadow = true;
  headPivot.add(neck);

  // Head & snout
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), m.deerCoat);
  skull.position.set(0, 0.68, 0.26);
  skull.scale.set(0.92, 0.9, 1.18);
  headPivot.add(skull);

  const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.15, 0.34, 8), m.deerCoat);
  snout.rotation.x = Math.PI / 2 + 0.12;
  snout.position.set(0, 0.62, 0.48);
  headPivot.add(snout);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), m.deerHoof);
  nose.position.set(0, 0.6, 0.66);
  headPivot.add(nose);

  // Ears
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.28, 5), m.deerCoat);
    ear.position.set(side * 0.2, 0.84, 0.16);
    ear.rotation.z = -side * 0.65;
    ear.rotation.x = -0.2;
    headPivot.add(ear);

    // Softly glowing woodland eyes so deer stand out through the dark forest mist!
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), m.deerEye);
    eye.position.set(side * 0.17, 0.73, 0.38);
    headPivot.add(eye);
  }

  // MAJESTIC BRANCHING ANTLERS!
  for (const side of [-1, 1]) {
    const antlerRoot = new THREE.Group();
    antlerRoot.position.set(side * 0.11, 0.85, 0.22);

    const mainBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.045, 0.85, 6), m.deerAntler);
    mainBeam.position.set(side * 0.22, 0.36, -0.04);
    mainBeam.rotation.z = -side * 0.52;
    mainBeam.rotation.x = -0.15;
    antlerRoot.add(mainBeam);

    const tine1 = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.032, 0.42, 5), m.deerAntler);
    tine1.position.set(side * 0.18, 0.42, 0.14);
    tine1.rotation.x = 0.55;
    tine1.rotation.z = -side * 0.2;
    antlerRoot.add(tine1);

    const tine2 = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.028, 0.45, 5), m.deerAntler);
    tine2.position.set(side * 0.42, 0.66, 0.02);
    tine2.rotation.z = -side * 0.1;
    antlerRoot.add(tine2);

    const tine3 = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.025, 0.34, 5), m.deerAntler);
    tine3.position.set(side * 0.46, 0.52, -0.16);
    tine3.rotation.x = -0.5;
    tine3.rotation.z = -side * 0.6;
    antlerRoot.add(tine3);

    headPivot.add(antlerRoot);
  }

  // If crossing deer, add a subtle glowing amber ground telegraph toward its destination lane!
  let warningMesh: THREE.Mesh | undefined;
  if (kind === 'deer_crossing') {
    const dir = Math.sign(LANE_X[targetLane] - LANE_X[lane]);
    warningMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(Math.abs(LANE_X[targetLane] - LANE_X[lane]) + 1.4, 1.3),
      new THREE.MeshBasicMaterial({
        color: 0xffb84d,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      })
    );
    warningMesh.rotation.x = -Math.PI / 2;
    warningMesh.position.set(dir * (Math.abs(LANE_X[targetLane] - LANE_X[lane]) / 2), 0.04, 0);
    group.add(warningMesh);
  }

  return {
    id: nextEntityId++,
    kind,
    mesh: group,
    lane,
    targetLane,
    x,
    z,
    rotY: 0,
    radius: 1.15,
    height: DIMENSIONS.DEER_HEIGHT,
    centerY: 1.25,
    length: 1.9,
    speedOffset: 0,
    hasRamp: false,
    topSurfaceY: 0,
    crossingStarted: false,
    crossingProgress: 0,
    startX: x,
    targetX: LANE_X[targetLane],
    nearMissAwarded: false,
    deerLegs,
    deerHead: headPivot,
    warningMesh,
  };
}

/**
 * Position an obstacle cleanly anywhere in the 3D open world
 */
export function placeObstacleAt(
  obs: GameObstacle,
  x: number,
  z: number,
  rotY = 0
): GameObstacle {
  obs.x = x;
  obs.z = z;
  obs.rotY = rotY;
  obs.startX = x;
  obs.targetX = x;
  obs.mesh.position.set(x, 0, z);
  obs.mesh.rotation.y = rotY;
  return obs;
}

/**
 * Giant Shimmering Spider Web Trap (piège à toile — payez en pollen pour sortir !)
 */
export function createSpiderWeb(
  x: number,
  centerY: number,
  z: number,
  rotY: number
): GameObstacle {
  const m = mats();
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotY;

  const postHeight = centerY + 2.3;
  for (const side of [-1, 1]) {
    const stake = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.19, postHeight, 7),
      m.bark
    );
    stake.position.set(side * 2.1, postHeight / 2, 0);
    stake.rotation.z = side * -0.05;
    stake.castShadow = true;
    group.add(stake);
  }

  const webRoot = new THREE.Group();
  webRoot.position.set(0, centerY, 0);
  group.add(webRoot);

  // 10 radial silk spokes
  const spokeGeo = new THREE.CylinderGeometry(0.022, 0.022, 4.1, 5);
  for (let i = 0; i < 5; i++) {
    const spoke = new THREE.Mesh(spokeGeo, m.webSilk);
    spoke.rotation.z = (i / 5) * Math.PI;
    webRoot.add(spoke);
  }

  // 4 concentric octagonal silk rings
  const ringRadii = [0.55, 1.0, 1.48, 1.95];
  for (const r of ringRadii) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.028, 6, 8), m.webSilk);
    webRoot.add(ring);
  }

  // 8 glistening dewdrop pearls catching sunlight
  const dewGeo = new THREE.SphereGeometry(0.075, 8, 8);
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2 + 0.2;
    const dist = i % 2 === 0 ? 1.48 : 1.0;
    const dew = new THREE.Mesh(dewGeo, m.webDew);
    dew.position.set(Math.cos(angle) * dist, Math.sin(angle) * dist, 0.04);
    webRoot.add(dew);
  }

  return {
    id: nextEntityId++,
    kind: 'spider_web',
    mesh: group,
    lane: 1,
    targetLane: 1,
    x,
    z,
    rotY,
    radius: 1.85,
    height: centerY + 1.9,
    centerY,
    length: 1.2,
    speedOffset: 0,
    hasRamp: false,
    topSurfaceY: 0,
    crossingStarted: false,
    crossingProgress: 0,
    startX: x,
    targetX: x,
    nearMissAwarded: false,
  };
}

/**
 * Twisted Thorny Bramble Trap (piège de ronces!)
 */
export function createBrambleTrap(x: number, z: number, rotY: number): GameObstacle {
  const m = mats();
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotY;

  for (let i = 0; i < 3; i++) {
    const arc = new THREE.Mesh(
      new THREE.TorusGeometry(1.55 - i * 0.16, 0.18, 7, 16, Math.PI),
      m.brambleWood
    );
    arc.position.y = 0.05;
    arc.rotation.y = (i - 1) * 0.42;
    arc.castShadow = true;
    group.add(arc);
  }

  // Bright warning thorns sticking out so trap reads vividly in sunlight
  const thornGeo = new THREE.ConeGeometry(0.11, 0.46, 5);
  for (let i = 0; i < 9; i++) {
    const a = 0.25 + (i / 8) * (Math.PI - 0.5);
    const thorn = new THREE.Mesh(thornGeo, m.brambleThorn);
    thorn.position.set(Math.cos(a) * 1.55, Math.sin(a) * 1.55, (i % 2 === 0 ? 1 : -1) * 0.22);
    thorn.rotation.z = a - Math.PI / 2;
    group.add(thorn);
  }

  return {
    id: nextEntityId++,
    kind: 'bramble_trap',
    mesh: group,
    lane: 1,
    targetLane: 1,
    x,
    z,
    rotY,
    radius: 1.75,
    height: 3.1,
    centerY: 1.6,
    length: 2.2,
    speedOffset: 0,
    hasRamp: false,
    topSurfaceY: 0,
    crossingStarted: false,
    crossingProgress: 0,
    startX: x,
    targetX: x,
    nearMissAwarded: false,
  };
}

/**
 * Glowing Toxic Spore Trap (champignon à spores toxiques pulsantes!)
 */
export function createSporeTrap(x: number, z: number, rotY: number): GameObstacle {
  const m = mats();
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotY;

  const stemMat = new THREE.MeshStandardMaterial({ color: 0xe6dcc8, roughness: 0.78 });
  for (let i = 0; i < 3; i++) {
    const s = i === 0 ? 1.15 : 0.75;
    const ox = i === 0 ? 0 : i === 1 ? -0.68 : 0.65;
    const oz = i === 0 ? 0 : i === 1 ? 0.35 : -0.32;
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18 * s, 0.28 * s, 0.9 * s, 8),
      stemMat
    );
    stem.position.set(ox, 0.45 * s, oz);
    stem.castShadow = true;
    group.add(stem);

    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.58 * s, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.58),
      m.sporeCap
    );
    cap.position.set(ox, 0.85 * s, oz);
    cap.castShadow = true;
    group.add(cap);
  }

  // Pulsing translucent toxic spore cloud hovering above mushrooms
  const pulseMesh = new THREE.Mesh(new THREE.SphereGeometry(1.85, 16, 12), m.sporeCloud);
  pulseMesh.position.y = 1.9;
  group.add(pulseMesh);

  return {
    id: nextEntityId++,
    kind: 'spore_trap',
    mesh: group,
    lane: 1,
    targetLane: 1,
    x,
    z,
    rotY,
    radius: 1.85,
    height: 3.5,
    centerY: 1.9,
    length: 2.6,
    speedOffset: 0,
    hasRamp: false,
    topSurfaceY: 0,
    crossingStarted: false,
    crossingProgress: 0,
    startX: x,
    targetX: x,
    nearMissAwarded: false,
    pulseMesh,
  };
}

/**
 * Barricade de troncs empilés (hard 3D obstacle: fly high over or wide around!)
 */
export function createStackedTrunks(x: number, z: number, rotY: number): GameObstacle {
  const m = mats();
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotY;

  const r = 0.92;
  const logLen = 8.4;
  const logGeo = new THREE.CylinderGeometry(r * 0.96, r * 1.02, logLen, 12);
  const logMats = [m.bark, m.woodEnd, m.woodEnd];

  // Pyramid of 3 bottom trunks + 2 top trunks
  const offsets: [number, number][] = [
    [-1.1, r],
    [0, r],
    [1.1, r],
    [-0.58, r * 2.55],
    [0.58, r * 2.55],
  ];
  for (const [oz, oy] of offsets) {
    const log = new THREE.Mesh(logGeo, logMats);
    log.rotation.z = Math.PI / 2;
    log.position.set(0, oy, oz);
    log.castShadow = true;
    log.receiveShadow = true;
    group.add(log);
  }

  // Moss carpet & bracket fungi warning strip across top crest
  const mossTop = new THREE.Mesh(new THREE.BoxGeometry(logLen * 0.92, 0.16, 1.4), m.glowMoss);
  mossTop.position.set(0, 3.35, 0);
  group.add(mossTop);

  for (const side of [-1, 1]) {
    const fungus = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.16, 0.12, 8), m.shelfFungi);
    fungus.position.set(side * 3.1, 2.2, 1.42);
    fungus.rotation.x = 0.35;
    group.add(fungus);
  }

  return {
    id: nextEntityId++,
    kind: 'stacked_trunks',
    mesh: group,
    lane: 1,
    targetLane: 1,
    x,
    z,
    rotY,
    width: 8.8,
    radius: 4.4,
    height: 4.3,
    centerY: 2.15,
    length: 3.6,
    speedOffset: 0,
    hasRamp: false,
    topSurfaceY: 4.3,
    crossingStarted: false,
    crossingProgress: 0,
    startX: x,
    targetX: x,
    nearMissAwarded: false,
  };
}

/**
 * Tronc pendulaire géant (hard 3D animated swinging obstacle!)
 */
export function createSwingingLog(x: number, z: number, rotY: number): GameObstacle {
  const m = mats();
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotY;

  const armLen = 4.6;
  const pivotY = 7.0;

  // Two tall ancient wooden pillars framing the pendulum gate
  for (const side of [-1, 1]) {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.5, 7.4, 8), m.bark);
    pillar.position.set(side * 4.2, 3.7, 0);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    group.add(pillar);
  }

  // Heavy top crossbeam
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 9.2, 8), m.bark);
  beam.rotation.z = Math.PI / 2;
  beam.position.y = pivotY;
  beam.castShadow = true;
  group.add(beam);

  // Swinging pendulum pivot suspended from center of crossbeam
  const swingPivot = new THREE.Group();
  swingPivot.position.set(0, pivotY, 0);
  group.add(swingPivot);

  for (const side of [-1, 1]) {
    const vine = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, armLen, 6), m.vine);
    vine.position.set(side * 0.85, -armLen / 2, 0);
    swingPivot.add(vine);
  }

  const log = new THREE.Mesh(
    new THREE.CylinderGeometry(0.62, 0.62, 2.6, 12),
    [m.bark, m.woodEnd, m.woodEnd]
  );
  log.rotation.z = Math.PI / 2;
  log.position.y = -armLen;
  log.castShadow = true;
  swingPivot.add(log);

  // Bright warning thorns around the swinging log
  const thornGeo = new THREE.ConeGeometry(0.14, 0.48, 5);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const thorn = new THREE.Mesh(thornGeo, m.brambleThorn);
    thorn.position.set(((i % 3) - 1) * 0.72, -armLen + Math.cos(a) * 0.72, Math.sin(a) * 0.72);
    thorn.rotation.x = a;
    swingPivot.add(thorn);
  }

  return {
    id: nextEntityId++,
    kind: 'swinging_log',
    mesh: group,
    lane: 1,
    targetLane: 1,
    x,
    z,
    rotY,
    width: 8.8,
    radius: 4.4,
    height: 7.4,
    centerY: 3.2,
    length: 2.4,
    speedOffset: 0,
    hasRamp: false,
    topSurfaceY: 0,
    crossingStarted: false,
    crossingProgress: 0,
    startX: x,
    targetX: x,
    nearMissAwarded: false,
    swingPivot,
    swingPhase: Math.random() * Math.PI * 2,
    swingAmplitude: 0.72,
    swingArmLength: armLen,
    swingPivotY: pivotY,
  };
}

/**
 * Muraille de ronces avec étroit passage circulaire lumineux au centre!
 */
export function createThornGate(x: number, z: number, rotY: number): GameObstacle {
  const m = mats();
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotY;

  const gapY = 2.7;
  const gapR = 1.45;
  const wallWidth = 8.6;
  const wallHeight = 5.8;

  // Build bramble wall shape with a circular fly-through opening in the center
  const shape = new THREE.Shape();
  shape.moveTo(-wallWidth / 2, 0);
  shape.lineTo(wallWidth / 2, 0);
  shape.lineTo(wallWidth / 2, wallHeight);
  shape.lineTo(-wallWidth / 2, wallHeight);
  shape.closePath();

  const hole = new THREE.Path();
  hole.absarc(0, gapY, gapR, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const wallGeo = new THREE.ExtrudeGeometry(shape, { depth: 1.0, bevelEnabled: false });
  wallGeo.translate(0, 0, -0.5);
  const wallMesh = new THREE.Mesh(wallGeo, m.brambleWood);
  wallMesh.castShadow = true;
  wallMesh.receiveShadow = true;
  group.add(wallMesh);

  // Luminous emerald-gold ring framing the narrow center hole clearly!
  const glowRing = new THREE.Mesh(
    new THREE.TorusGeometry(gapR + 0.08, 0.14, 10, 26),
    new THREE.MeshStandardMaterial({
      color: 0xffe46b,
      emissive: 0x5ef2a5,
      emissiveIntensity: 1.15,
      roughness: 0.25,
    })
  );
  glowRing.position.set(0, gapY, 0);
  group.add(glowRing);

  // Warning thorns ringing the outer wall edges
  const thornGeo = new THREE.ConeGeometry(0.16, 0.55, 5);
  for (let i = -3; i <= 3; i++) {
    const tTop = new THREE.Mesh(thornGeo, m.brambleThorn);
    tTop.position.set(i * 1.15, wallHeight + 0.2, 0);
    group.add(tTop);
  }

  return {
    id: nextEntityId++,
    kind: 'thorn_gate',
    mesh: group,
    lane: 1,
    targetLane: 1,
    x,
    z,
    rotY,
    width: wallWidth,
    radius: 4.3,
    height: wallHeight,
    centerY: wallHeight / 2,
    length: 1.8,
    speedOffset: 0,
    hasRamp: false,
    topSurfaceY: 0,
    crossingStarted: false,
    crossingProgress: 0,
    startX: x,
    targetX: x,
    nearMissAwarded: false,
    gateGapY: gapY,
    gateGapRadius: gapR,
  };
}

/**
 * Desert Saguaro Cactus (custom desert obstacle!)
 */
export function createDesertCactus(x: number, z: number, rotY: number): GameObstacle {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotY;

  const cactusMat = new THREE.MeshStandardMaterial({
    color: 0x3b8c52,
    roughness: 0.78,
  });
  const spineMat = new THREE.MeshStandardMaterial({
    color: 0xf4e8c1,
    roughness: 0.65,
  });
  const blossomMat = new THREE.MeshStandardMaterial({
    color: 0xff5fa2,
    emissive: 0x9c1e55,
    emissiveIntensity: 0.45,
    roughness: 0.45,
  });

  // Main tall ribbed trunk
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.68, 4.6, 10), cactusMat);
  stem.position.y = 2.3;
  stem.castShadow = true;
  stem.receiveShadow = true;
  group.add(stem);

  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.56, 10, 8), cactusMat);
  cap.position.y = 4.6;
  group.add(cap);

  // Branching left & right Saguaro arms
  const armSpecs: [number, number, number][] = [
    [-1, 2.2, 1.8],
    [1, 2.75, 1.45],
  ];
  for (const [side, ay, ah] of armSpecs) {
    const horiz = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 1.25, 8), cactusMat);
    horiz.rotation.z = Math.PI / 2;
    horiz.position.set(side * 0.85, ay, 0);
    horiz.castShadow = true;
    group.add(horiz);

    const vert = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, ah, 8), cactusMat);
    vert.position.set(side * 1.42, ay + ah / 2, 0);
    vert.castShadow = true;
    group.add(vert);

    const armCap = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 8), cactusMat);
    armCap.position.set(side * 1.42, ay + ah, 0);
    group.add(armCap);

    // Bright desert flower on top of each arm!
    const bloom = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2, 0), blossomMat);
    bloom.position.set(side * 1.42, ay + ah + 0.28, 0);
    group.add(bloom);
  }

  // Main crown blossom + subtle cream spines
  const topBloom = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), blossomMat);
  topBloom.position.set(0, 5.15, 0);
  group.add(topBloom);

  const spineGeo = new THREE.ConeGeometry(0.05, 0.22, 4);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const spine = new THREE.Mesh(spineGeo, spineMat);
    spine.position.set(Math.cos(a) * 0.62, 1.4 + (i % 4) * 0.85, Math.sin(a) * 0.62);
    spine.rotation.z = -Math.cos(a) * 1.2;
    spine.rotation.x = Math.sin(a) * 1.2;
    group.add(spine);
  }

  return {
    id: nextEntityId++,
    kind: 'desert_cactus',
    mesh: group,
    lane: 1,
    targetLane: 1,
    x,
    z,
    rotY,
    radius: 1.55,
    height: 4.9,
    centerY: 2.4,
    length: 1.8,
    speedOffset: 0,
    hasRamp: false,
    topSurfaceY: 0,
    crossingStarted: false,
    crossingProgress: 0,
    startX: x,
    targetX: x,
    nearMissAwarded: false,
  };
}

/**
 * Desert Sandstone Temple Arch / Ruins (custom desert obstacle!)
 */
export function createDesertRuins(x: number, z: number, rotY: number): GameObstacle {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotY;

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xd9a86c,
    roughness: 0.88,
  });
  const darkStoneMat = new THREE.MeshStandardMaterial({
    color: 0xb07c46,
    roughness: 0.92,
  });
  const glyphMat = new THREE.MeshStandardMaterial({
    color: 0x3ef7ff,
    emissive: 0x0ca6b8,
    emissiveIntensity: 0.95,
    roughness: 0.25,
  });

  for (const side of [-1, 1]) {
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.9, 2.0), darkStoneMat);
    base.position.set(side * 3.0, 0.45, 0);
    base.castShadow = true;
    base.receiveShadow = true;
    group.add(base);

    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.35, 3.8, 1.4), stoneMat);
    pillar.position.set(side * 3.0, 2.8, 0);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    group.add(pillar);

    // Glowing turquoise-cyan glyph strip on pillars
    const glyph = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.8, 1.48), glyphMat);
    glyph.position.set(side * 3.0, 2.7, 0);
    group.add(glyph);
  }

  // Heavy stepped lintel beam connecting both temple pillars
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(8.0, 0.95, 1.85), stoneMat);
  lintel.position.set(0, 4.95, 0);
  lintel.castShadow = true;
  group.add(lintel);

  const crest = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.55, 1.5), darkStoneMat);
  crest.position.set(0, 5.65, 0);
  group.add(crest);

  return {
    id: nextEntityId++,
    kind: 'desert_ruins',
    mesh: group,
    lane: 1,
    targetLane: 1,
    x,
    z,
    rotY,
    width: 8.0,
    radius: 4.0,
    height: 5.2,
    centerY: 2.6,
    length: 2.0,
    speedOffset: 0,
    hasRamp: false,
    topSurfaceY: 5.4,
    crossingStarted: false,
    crossingProgress: 0,
    startX: x,
    targetX: x,
    nearMissAwarded: false,
  };
}

/**
 * Pop-up Ground Eruptor (obstacle qui jaillit du sol avec anneau d'alerte !)
 */
export function createGroundEruptor(
  x: number,
  z: number,
  biome: 'forest' | 'desert' | 'snow' | 'autumn_glade' | 'hell'
): GameObstacle {
  const group = new THREE.Group();
  group.position.set(x, 0, z);

  // Pulsing ground warning ring + dark fissure disc
  const ringMat = new THREE.MeshStandardMaterial({
    color: biome === 'snow' ? 0x60dfff : biome === 'hell' ? 0xff451f : 0xff6b35,
    emissive: biome === 'snow' ? 0x0088cc : biome === 'hell' ? 0xff2200 : 0xff3b00,
    emissiveIntensity: biome === 'hell' ? 1.85 : 1.4,
    roughness: 0.3,
  });
  const eruptRing = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.14, 8, 22), ringMat);
  eruptRing.rotation.x = Math.PI / 2;
  eruptRing.position.y = 0.08;
  group.add(eruptRing);

  const crackDisc = new THREE.Mesh(
    new THREE.CircleGeometry(1.55, 18),
    new THREE.MeshBasicMaterial({
      color:
        biome === 'desert'
          ? 0x5c3614
          : biome === 'snow'
          ? 0x1a3f5c
          : biome === 'hell'
          ? 0x4f0e08
          : 0x1c1410,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    })
  );
  crackDisc.rotation.x = -Math.PI / 2;
  crackDisc.position.y = 0.03;
  group.add(crackDisc);

  // Rising underground spike cluster (starts buried at y = -4.8!)
  const eruptMesh = new THREE.Group();
  eruptMesh.position.y = -4.8;
  group.add(eruptMesh);

  const mainColor =
    biome === 'desert'
      ? 0xd99b43
      : biome === 'snow'
      ? 0x8be4ff
      : biome === 'hell'
      ? 0x2b171b
      : biome === 'autumn_glade'
      ? 0xb84aff
      : 0x4f3222;
  const accentColor =
    biome === 'desert'
      ? 0xffae24
      : biome === 'snow'
      ? 0xe8fbff
      : biome === 'hell'
      ? 0xff6b1a
      : biome === 'autumn_glade'
      ? 0xff9b33
      : 0xff5e78;

  const mainMat = new THREE.MeshStandardMaterial({
    color: mainColor,
    roughness: biome === 'autumn_glade' || biome === 'snow' ? 0.28 : 0.82,
    emissive:
      biome === 'autumn_glade'
        ? 0x4a126e
        : biome === 'snow'
        ? 0x1d7aa6
        : biome === 'hell'
        ? 0x6b1108
        : 0x000000,
    emissiveIntensity: biome === 'autumn_glade' || biome === 'snow' || biome === 'hell' ? 0.52 : 0,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 0.72,
    roughness: 0.3,
  });

  // Tall central bursting spire
  const centerSpire = new THREE.Mesh(new THREE.ConeGeometry(0.75, 4.6, 6), mainMat);
  centerSpire.position.y = 2.3;
  centerSpire.castShadow = true;
  eruptMesh.add(centerSpire);

  // Ring of jagged angled secondary spikes
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const h = 2.4 + (i % 2) * 1.1;
    const spike = new THREE.Mesh(
      new THREE.ConeGeometry(0.42, h, 5),
      i % 2 === 0 ? mainMat : accentMat
    );
    spike.position.set(Math.cos(a) * 0.92, h * 0.44, Math.sin(a) * 0.92);
    spike.rotation.z = -Math.cos(a) * 0.28;
    spike.rotation.x = Math.sin(a) * 0.28;
    spike.castShadow = true;
    eruptMesh.add(spike);
  }

  return {
    id: nextEntityId++,
    kind: 'ground_eruptor',
    mesh: group,
    lane: 1,
    targetLane: 1,
    x,
    z,
    rotY: 0,
    radius: 1.65,
    height: 4.5,
    centerY: 2.2,
    length: 2.8,
    speedOffset: 0,
    hasRamp: false,
    topSurfaceY: 0,
    crossingStarted: false,
    crossingProgress: 0,
    startX: x,
    targetX: x,
    nearMissAwarded: false,
    eruptMesh,
    eruptRing,
    eruptProgress: 0,
    eruptState: 'idle',
    eruptWarningTimer: 0,
    eruptBiome: biome,
  };
}

/**
 * Snow Ice Archway (custom snow obstacle!)
 */
export function createIceArch(x: number, z: number, rotY: number): GameObstacle {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotY;

  const iceMat = new THREE.MeshStandardMaterial({
    color: 0x9ce8ff,
    emissive: 0x2084b8,
    emissiveIntensity: 0.35,
    metalness: 0.25,
    roughness: 0.14,
  });
  const snowCapMat = new THREE.MeshStandardMaterial({ color: 0xf4faff, roughness: 0.85 });

  for (const side of [-1, 1]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.4, 4.9, 1.5), iceMat);
    pillar.position.set(side * 3.2, 2.45, 0);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    group.add(pillar);

    const drift = new THREE.Mesh(new THREE.SphereGeometry(0.95, 10, 8), snowCapMat);
    drift.scale.set(1.2, 0.48, 1.15);
    drift.position.set(side * 3.2, 0.2, 0);
    group.add(drift);
  }

  const lintel = new THREE.Mesh(new THREE.BoxGeometry(8.4, 1.15, 1.7), iceMat);
  lintel.position.set(0, 5.15, 0);
  lintel.castShadow = true;
  group.add(lintel);

  const snowRoof = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.38, 1.9), snowCapMat);
  snowRoof.position.set(0, 5.82, 0);
  group.add(snowRoof);

  // Hanging icicles underneath lintel
  const icicleGeo = new THREE.ConeGeometry(0.18, 0.88, 5);
  for (let i = -2; i <= 2; i++) {
    const icicle = new THREE.Mesh(icicleGeo, iceMat);
    icicle.rotation.x = Math.PI;
    icicle.position.set(i * 1.15, 4.35, 0);
    group.add(icicle);
  }

  return {
    id: nextEntityId++,
    kind: 'snow_ice_arch',
    mesh: group,
    lane: 1,
    targetLane: 1,
    x,
    z,
    rotY,
    width: 8.4,
    radius: 4.2,
    height: 5.8,
    centerY: 2.9,
    length: 2.0,
    speedOffset: 0,
    hasRamp: false,
    topSurfaceY: 5.8,
    crossingStarted: false,
    crossingProgress: 0,
    startX: x,
    targetX: x,
    nearMissAwarded: false,
  };
}

/**
 * Giant Jagged Frost Crystal (custom snow obstacle!)
 */
export function createFrostCrystal(x: number, z: number, rotY: number): GameObstacle {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotY;

  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0x7ae5ff,
    emissive: 0x1b7ea8,
    emissiveIntensity: 0.45,
    metalness: 0.35,
    roughness: 0.12,
  });

  const main = new THREE.Mesh(new THREE.ConeGeometry(0.95, 4.8, 6), crystalMat);
  main.position.y = 2.4;
  main.castShadow = true;
  group.add(main);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.3;
    const sub = new THREE.Mesh(new THREE.ConeGeometry(0.48, 2.8, 5), crystalMat);
    sub.position.set(Math.cos(a) * 0.85, 1.2, Math.sin(a) * 0.85);
    sub.rotation.z = -Math.cos(a) * 0.32;
    sub.rotation.x = Math.sin(a) * 0.32;
    sub.castShadow = true;
    group.add(sub);
  }

  return {
    id: nextEntityId++,
    kind: 'snow_crystal',
    mesh: group,
    lane: 1,
    targetLane: 1,
    x,
    z,
    rotY,
    radius: 1.55,
    height: 4.8,
    centerY: 2.3,
    length: 1.8,
    speedOffset: 0,
    hasRamp: false,
    topSurfaceY: 0,
    crossingStarted: false,
    crossingProgress: 0,
    startX: x,
    targetX: x,
    nearMissAwarded: false,
  };
}

/**
 * Fiery Obsidian Lava Pillar (custom Hell obstacle!)
 */
export function createLavaPillar(x: number, z: number, rotY: number): GameObstacle {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotY;

  const obsidianMat = new THREE.MeshStandardMaterial({
    color: 0x26151a,
    emissive: 0x3b0b08,
    emissiveIntensity: 0.35,
    roughness: 0.85,
  });
  const lavaMat = new THREE.MeshStandardMaterial({
    color: 0xffae24,
    emissive: 0xff4500,
    emissiveIntensity: 1.85,
    roughness: 0.22,
  });

  const main = new THREE.Mesh(new THREE.ConeGeometry(1.05, 5.4, 6), obsidianMat);
  main.position.y = 2.7;
  main.castShadow = true;
  group.add(main);

  // Glowing molten lava rings wrapping the spire
  for (let i = 0; i < 3; i++) {
    const r = 0.88 - i * 0.2;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.08, 8, 16), lavaMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 1.2 + i * 1.15;
    group.add(ring);
  }

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.35;
    const shard = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.7, 5), lavaMat);
    shard.position.set(Math.cos(a) * 0.92, 1.15, Math.sin(a) * 0.92);
    shard.rotation.z = -Math.cos(a) * 0.34;
    shard.rotation.x = Math.sin(a) * 0.34;
    group.add(shard);
  }

  return {
    id: nextEntityId++,
    kind: 'hell_lava_pillar',
    mesh: group,
    lane: 1,
    targetLane: 1,
    x,
    z,
    rotY,
    radius: 1.75,
    height: 5.4,
    centerY: 2.6,
    length: 2.0,
    speedOffset: 0,
    hasRamp: false,
    topSurfaceY: 0,
    crossingStarted: false,
    crossingProgress: 0,
    startX: x,
    targetX: x,
    nearMissAwarded: false,
  };
}

/**
 * Infernal Obsidian & Flame Archway (custom Hell hard obstacle!)
 */
export function createFireArch(x: number, z: number, rotY: number): GameObstacle {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotY;

  const obsidianMat = new THREE.MeshStandardMaterial({
    color: 0x241318,
    roughness: 0.86,
  });
  const magmaMat = new THREE.MeshStandardMaterial({
    color: 0xff8c2b,
    emissive: 0xff2e00,
    emissiveIntensity: 1.7,
    roughness: 0.25,
  });

  for (const side of [-1, 1]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.5, 5.2, 1.6), obsidianMat);
    pillar.position.set(side * 3.2, 2.6, 0);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    group.add(pillar);

    const vein = new THREE.Mesh(new THREE.BoxGeometry(0.28, 4.4, 1.68), magmaMat);
    vein.position.set(side * 3.2, 2.6, 0);
    group.add(vein);
  }

  const lintel = new THREE.Mesh(new THREE.BoxGeometry(8.6, 1.15, 1.85), obsidianMat);
  lintel.position.set(0, 5.25, 0);
  lintel.castShadow = true;
  group.add(lintel);

  const glowBar = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.3, 1.92), magmaMat);
  glowBar.position.set(0, 4.82, 0);
  group.add(glowBar);

  // Flame spikes crowning the arch
  const flameGeo = new THREE.ConeGeometry(0.32, 1.15, 5);
  for (let i = -3; i <= 3; i++) {
    const flame = new THREE.Mesh(flameGeo, magmaMat);
    flame.position.set(i * 1.05, 6.25, 0);
    group.add(flame);
  }

  return {
    id: nextEntityId++,
    kind: 'hell_fire_arch',
    mesh: group,
    lane: 1,
    targetLane: 1,
    x,
    z,
    rotY,
    width: 8.6,
    radius: 4.3,
    height: 6.0,
    centerY: 3.0,
    length: 2.0,
    speedOffset: 0,
    hasRamp: false,
    topSurfaceY: 6.0,
    crossingStarted: false,
    crossingProgress: 0,
    startX: x,
    targetX: x,
    nearMissAwarded: false,
  };
}

/**
 * Aerial Predator Bird (oiseau prédateur qui tourne et plonge dans le ciel!)
 */
export function createPredatorBird(
  x: number,
  y: number,
  z: number,
  biome: BiomeId
): GameObstacle {
  const group = new THREE.Group();
  group.position.set(x, y, z);

  const palette: Record<
    BiomeId,
    { body: number; wing: number; belly: number; beak: number; eye: number; emissive: number }
  > = {
    forest: {
      body: 0x5c3621,
      wing: 0x3b2114,
      belly: 0xd9be93,
      beak: 0xf5b324,
      eye: 0xffdd57,
      emissive: 0xff9900,
    },
    desert: {
      body: 0xb8763e,
      wing: 0x7a4821,
      belly: 0xf2dfc1,
      beak: 0xffc845,
      eye: 0xffe46b,
      emissive: 0xffa600,
    },
    snow: {
      body: 0xe3f2ff,
      wing: 0x8fb8d6,
      belly: 0xffffff,
      beak: 0xffa928,
      eye: 0x45f0ff,
      emissive: 0x00b7ff,
    },
    autumn_glade: {
      body: 0x993424,
      wing: 0x5e1b14,
      belly: 0xf0be86,
      beak: 0xffb830,
      eye: 0xffe066,
      emissive: 0xff8c1a,
    },
    hell: {
      body: 0x1e1118,
      wing: 0x3d141c,
      belly: 0x611c18,
      beak: 0xff7b1c,
      eye: 0xff3b1f,
      emissive: 0xff2200,
    },
  };

  const pal = palette[biome];
  const bodyMat = new THREE.MeshStandardMaterial({
    color: pal.body,
    roughness: 0.72,
    flatShading: true,
  });
  const wingMat = new THREE.MeshStandardMaterial({
    color: pal.wing,
    roughness: 0.68,
    flatShading: true,
  });
  const tipMat = new THREE.MeshStandardMaterial({
    color: biome === 'hell' ? 0xff5a1f : pal.wing,
    emissive: biome === 'hell' ? 0xff2200 : 0x000000,
    emissiveIntensity: biome === 'hell' ? 1.1 : 0,
    roughness: 0.55,
    flatShading: true,
  });
  const bellyMat = new THREE.MeshStandardMaterial({
    color: pal.belly,
    roughness: 0.8,
  });
  const beakMat = new THREE.MeshStandardMaterial({
    color: pal.beak,
    roughness: 0.35,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: pal.eye,
    emissive: pal.emissive,
    emissiveIntensity: 1.7,
    roughness: 0.15,
  });

  // Streamlined body facing +Z
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.46, 1.15, 6, 10), bodyMat);
  torso.rotation.x = Math.PI / 2;
  torso.castShadow = true;
  group.add(torso);

  const belly = new THREE.Mesh(new THREE.CapsuleGeometry(0.36, 0.86, 5, 8), bellyMat);
  belly.rotation.x = Math.PI / 2;
  belly.position.set(0, -0.14, 0.05);
  group.add(belly);

  // Feathered neck ruff & fierce head
  const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.38, 1), bodyMat);
  head.position.set(0, 0.18, 0.92);
  head.scale.set(0.95, 0.92, 1.15);
  head.castShadow = true;
  group.add(head);

  // Hooked raptor beak
  const upperBeak = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.52, 5), beakMat);
  upperBeak.rotation.x = Math.PI / 2 + 0.25;
  upperBeak.position.set(0, 0.1, 1.42);
  group.add(upperBeak);

  // Glowing predator eyes
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), eyeMat);
    eye.position.set(side * 0.23, 0.24, 1.16);
    group.add(eye);
  }

  // Fanned tail feathers (-Z)
  for (let i = -2; i <= 2; i++) {
    const feather = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 1.15), i % 2 === 0 ? wingMat : tipMat);
    feather.position.set(i * 0.18, 0.06, -1.25);
    feather.rotation.y = -i * 0.18;
    group.add(feather);
  }

  // Tucked talons underneath
  for (const side of [-1, 1]) {
    const talon = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.34, 4), beakMat);
    talon.rotation.x = Math.PI / 1.6;
    talon.position.set(side * 0.2, -0.45, -0.15);
    group.add(talon);
  }

  // Two wide articulated wing groups for dramatic soaring/flapping
  const buildWing = (side: -1 | 1): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.36, 0.12, 0.15);

    const inner = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.1, 0.92), wingMat);
    inner.position.set(side * 0.68, 0, -0.05);
    inner.rotation.y = side * 0.12;
    inner.castShadow = true;
    pivot.add(inner);

    const outer = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 0.68), tipMat);
    outer.position.set(side * 1.72, 0.05, -0.22);
    outer.rotation.y = side * 0.28;
    outer.rotation.z = side * 0.08;
    outer.castShadow = true;
    pivot.add(outer);

    for (let f = 0; f < 3; f++) {
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.62, 4), tipMat);
      tip.rotation.z = -side * (Math.PI / 2 - 0.14 * f);
      tip.rotation.y = side * 0.25;
      tip.position.set(side * (2.2 + f * 0.06), 0.05, -0.08 - f * 0.22);
      pivot.add(tip);
    }

    return pivot;
  };

  const leftWing = buildWing(-1);
  const rightWing = buildWing(1);
  group.add(leftWing, rightWing);

  return {
    id: nextEntityId++,
    kind: 'predator_bird',
    mesh: group,
    lane: 1,
    targetLane: 1,
    x,
    z,
    rotY: 0,
    radius: 1.55,
    height: 1.4,
    centerY: y,
    length: 2.6,
    speedOffset: 0,
    hasRamp: false,
    topSurfaceY: 0,
    crossingStarted: false,
    crossingProgress: 0,
    startX: x,
    targetX: x,
    nearMissAwarded: false,
    birdWings: [leftWing, rightWing],
    birdOrbitAngle: Math.random() * Math.PI * 2,
    birdOrbitRadius: 7.5 + Math.random() * 5.0,
    birdAnchorX: x,
    birdAnchorZ: z,
    birdBaseY: y,
    birdSwoopDone: false,
  };
}

/**
 * Collectible Currency Orbs, Power-ups & Rescue Quest Artifacts
 */
export function createCollectible(
  kind: CollectibleKind,
  lane: LaneIndex,
  y: number,
  z: number,
  customX?: number,
  medallionIndex = 0
): GameCollectible {
  const m = mats();
  const group = new THREE.Group();
  const x = customX ?? LANE_X[lane];
  group.position.set(x, y, z);

  if (kind === 'pollen') {
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 1), m.pollenCore);
    group.add(core);
    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.46, 10, 8), m.pollenGlow);
    group.add(halo);
  } else if (kind === 'sand_grain') {
    const sandMat = new THREE.MeshStandardMaterial({
      color: 0xffd269,
      emissive: 0xc97b16,
      emissiveIntensity: 1.1,
      metalness: 0.45,
      roughness: 0.2,
    });
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), sandMat);
    gem.scale.set(1.0, 0.72, 1.0);
    group.add(gem);
    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.48, 10, 8), m.pollenGlow);
    group.add(halo);
  } else if (kind === 'snowflake_coin') {
    const snowMat = new THREE.MeshStandardMaterial({
      color: 0xc8f7ff,
      emissive: 0x38c9ff,
      emissiveIntensity: 1.3,
      metalness: 0.3,
      roughness: 0.12,
    });
    for (let i = 0; i < 3; i++) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.11, 0.11), snowMat);
      arm.rotation.z = (i / 3) * Math.PI;
      group.add(arm);
    }
    const glow = new THREE.Mesh(
      new THREE.SphereGeometry(0.48, 10, 8),
      new THREE.MeshBasicMaterial({
        color: 0x8beeff,
        transparent: true,
        opacity: 0.28,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    group.add(glow);
  } else if (kind === 'acorn_gold') {
    const nutMat = new THREE.MeshStandardMaterial({
      color: 0xf5a623,
      emissive: 0xa65300,
      emissiveIntensity: 0.9,
      metalness: 0.45,
      roughness: 0.25,
    });
    const capMat = new THREE.MeshStandardMaterial({ color: 0x5c361a, roughness: 0.85 });
    const nut = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), nutMat);
    nut.scale.set(0.9, 1.15, 0.9);
    nut.position.y = -0.04;
    group.add(nut);
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.3, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.45),
      capMat
    );
    cap.position.y = 0.08;
    group.add(cap);
    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.46, 10, 8), m.pollenGlow);
    group.add(halo);
  } else if (kind === 'ember_gem') {
    const emberMat = new THREE.MeshStandardMaterial({
      color: 0xff6e2b,
      emissive: 0xff2200,
      emissiveIntensity: 1.65,
      metalness: 0.35,
      roughness: 0.16,
    });
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), emberMat);
    group.add(gem);
    const halo = new THREE.Mesh(
      new THREE.SphereGeometry(0.5, 10, 8),
      new THREE.MeshBasicMaterial({
        color: 0xff8c2b,
        transparent: true,
        opacity: 0.35,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    group.add(halo);
  } else if (kind === 'mega_currency') {
    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0xffe46b,
      emissive: 0x38d9a9,
      emissiveIntensity: 1.25,
      metalness: 0.72,
      roughness: 0.14,
    });
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), crystalMat);
    group.add(crystal);

    const ringGold = new THREE.Mesh(
      new THREE.TorusGeometry(0.76, 0.055, 8, 22),
      new THREE.MeshBasicMaterial({ color: 0xffd86b, transparent: true, opacity: 0.92 })
    );
    ringGold.rotation.x = Math.PI / 3;
    ringGold.rotation.y = Math.PI / 6;
    group.add(ringGold);

    const ringEmerald = new THREE.Mesh(
      new THREE.TorusGeometry(0.88, 0.045, 8, 22),
      new THREE.MeshBasicMaterial({ color: 0x5ef2a5, transparent: true, opacity: 0.85 })
    );
    ringEmerald.rotation.x = -Math.PI / 3;
    ringEmerald.rotation.z = Math.PI / 4;
    group.add(ringEmerald);

    const aura = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 12, 10),
      new THREE.MeshBasicMaterial({
        color: 0xffe478,
        transparent: true,
        opacity: 0.24,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    group.add(aura);
  } else if (kind === 'artifact_key') {
    const keyMat = new THREE.MeshStandardMaterial({
      color: 0xffe46b,
      emissive: 0xffb300,
      emissiveIntensity: 1.5,
      metalness: 0.9,
      roughness: 0.14,
    });
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.11, 10, 20), keyMat);
    bow.position.y = 0.45;
    group.add(bow);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.95, 8), keyMat);
    shaft.position.y = -0.25;
    group.add(shaft);
    const tooth1 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.12), keyMat);
    tooth1.position.set(0.2, -0.45, 0);
    group.add(tooth1);
    const tooth2 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.12), keyMat);
    tooth2.position.set(0.16, -0.66, 0);
    group.add(tooth2);
    // Tall glowing golden sky-beam so the player can spot the Key across the entire open world!
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.85, 55, 12, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xffe066,
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    beam.position.y = 26;
    group.add(beam);
  } else if (kind === 'artifact_medallion') {
    const palette = [0x5ef2a5, 0xffb833, 0x6ee7ff];
    const gemColor = palette[medallionIndex % palette.length];
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xffd54f,
      emissive: 0x8a6000,
      emissiveIntensity: 0.7,
      metalness: 0.85,
      roughness: 0.18,
    });
    const gemMat = new THREE.MeshStandardMaterial({
      color: gemColor,
      emissive: gemColor,
      emissiveIntensity: 1.5,
      roughness: 0.15,
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.11, 10, 22), goldMat);
    group.add(ring);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.14, 18), gemMat);
    disc.rotation.x = Math.PI / 2;
    group.add(disc);
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.85, 55, 12, 1, true),
      new THREE.MeshBasicMaterial({
        color: gemColor,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    beam.position.y = 26;
    group.add(beam);
  } else if (kind === 'magnet') {
    // 3D Fiole Aimant (10s) — glowing electric-violet magnetic glass potion vial!
    const magnetLiquid = new THREE.MeshStandardMaterial({
      color: 0xd06bff,
      emissive: 0x7c2eff,
      emissiveIntensity: 1.75,
      roughness: 0.14,
      metalness: 0.25,
    });
    const liquid = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), magnetLiquid);
    liquid.position.y = -0.05;
    group.add(liquid);

    const glassBulb = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 14), m.speedFlaskGlass);
    glassBulb.position.y = -0.03;
    group.add(glassBulb);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.26, 12), m.speedFlaskGlass);
    neck.position.y = 0.34;
    group.add(neck);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.028, 8, 16), magnetLiquid);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.45;
    group.add(rim);

    const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.085, 0.14, 10), m.speedFlaskCork);
    cork.position.y = 0.52;
    group.add(cork);

    for (let i = 0; i < 2; i++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.56, 0.042, 8, 22),
        new THREE.MeshBasicMaterial({ color: i === 0 ? 0xe0aaff : 0xff7ae5, transparent: true, opacity: 0.88 })
      );
      ring.rotation.x = i === 0 ? Math.PI / 2.8 : -Math.PI / 3;
      ring.rotation.z = i === 0 ? 0.35 : -0.45;
      group.add(ring);
    }
  } else if (kind === 'immortality_flask') {
    // 3D Fiole d'Immortalité (10s) — radiant golden-white divine elixir vial!
    const goldLiquid = new THREE.MeshStandardMaterial({
      color: 0xfff08a,
      emissive: 0xffb81c,
      emissiveIntensity: 1.95,
      roughness: 0.12,
      metalness: 0.35,
    });
    const liquid = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 12), goldLiquid);
    liquid.position.y = -0.05;
    group.add(liquid);

    const glassBulb = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 14), m.speedFlaskGlass);
    glassBulb.position.y = -0.03;
    group.add(glassBulb);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.15, 0.28, 12), m.speedFlaskGlass);
    neck.position.y = 0.36;
    group.add(neck);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.03, 8, 16), goldLiquid);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.48;
    group.add(rim);

    const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.09, 0.15, 10), m.speedFlaskCork);
    cork.position.y = 0.56;
    group.add(cork);

    for (let i = 0; i < 2; i++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.62, 0.048, 8, 24),
        new THREE.MeshBasicMaterial({ color: i === 0 ? 0xfff6b8 : 0xffcc33, transparent: true, opacity: 0.92 })
      );
      ring.rotation.x = i === 0 ? Math.PI / 3 : -Math.PI / 3;
      ring.rotation.y = i === 0 ? Math.PI / 4 : -Math.PI / 4;
      group.add(ring);
    }
  } else if (kind === 'speed_flask') {
    // Glowing cyan Speed Flask (Flacon de Vitesse!)
    const liquid = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), m.speedFlaskLiquid);
    liquid.position.y = -0.05;
    group.add(liquid);

    const glassBulb = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 14), m.speedFlaskGlass);
    glassBulb.position.y = -0.03;
    group.add(glassBulb);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.26, 12), m.speedFlaskGlass);
    neck.position.y = 0.34;
    group.add(neck);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.028, 8, 16), m.speedFlaskLiquid);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.45;
    group.add(rim);

    const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.085, 0.14, 10), m.speedFlaskCork);
    cork.position.y = 0.52;
    group.add(cork);

    const orbitRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.56, 0.045, 8, 20),
      new THREE.MeshBasicMaterial({ color: 0x5cf5ff, transparent: true, opacity: 0.85 })
    );
    orbitRing.rotation.x = Math.PI / 2.6;
    orbitRing.rotation.z = 0.35;
    group.add(orbitRing);
  } else {
    // Firefly Shield orb
    const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 1), m.shieldMat);
    group.add(orb);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.6, 0.05, 8, 18),
      new THREE.MeshBasicMaterial({ color: 0x9effcf })
    );
    ring.rotation.y = Math.PI / 4;
    group.add(ring);
  }

  return {
    id: nextEntityId++,
    kind,
    mesh: group,
    lane,
    x,
    y,
    z,
    collected: false,
    phase: Math.random() * Math.PI * 2,
  };
}
