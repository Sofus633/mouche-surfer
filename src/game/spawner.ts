import { DIMENSIONS, LaneIndex } from './constants';
import {
  CollectibleKind,
  createCollectible,
  createDeer,
  createHighBranch,
  createLowBranch,
  createTreeTrunk,
  GameCollectible,
  GameObstacle,
} from './models/obstacles';

export interface SpawnedChunk {
  obstacles: GameObstacle[];
  collectibles: GameCollectible[];
  chunkLength: number;
}

const ALL_LANES: LaneIndex[] = [0, 1, 2];

function randomLane(): LaneIndex {
  return ALL_LANES[Math.floor(Math.random() * 3)];
}

function otherLanes(lane: LaneIndex): LaneIndex[] {
  return ALL_LANES.filter((l) => l !== lane);
}

function addPollenLine(
  list: GameCollectible[],
  lane: LaneIndex,
  startZ: number,
  count: number,
  spacing: number,
  y: number
): void {
  for (let i = 0; i < count; i++) {
    list.push(createCollectible('pollen', lane, y, startZ - i * spacing));
  }
}

function addPollenArc(
  list: GameCollectible[],
  lane: LaneIndex,
  centerZ: number,
  count: number,
  span: number,
  baseY: number,
  peakBonus: number
): void {
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const z = centerZ + (0.5 - t) * span;
    const y = baseY + Math.sin(t * Math.PI) * peakBonus;
    list.push(createCollectible('pollen', lane, y, z));
  }
}

export class ForestSpawner {
  private chunksSpawned = 0;
  private lastPattern = -1;

  public reset(): void {
    this.chunksSpawned = 0;
    this.lastPattern = -1;
  }

  public spawnNextChunk(startZ: number, difficulty: number): SpawnedChunk {
    this.chunksSpawned++;
    const obstacles: GameObstacle[] = [];
    const collectibles: GameCollectible[] = [];

    // Pick a varied pattern (avoid repeating the exact same pattern twice in a row)
    const maxPattern = difficulty > 0.25 ? 7 : 5;
    let pattern = Math.floor(Math.random() * maxPattern);
    if (pattern === this.lastPattern) {
      pattern = (pattern + 1) % maxPattern;
    }
    this.lastPattern = pattern;

    let chunkLength = 30;

    switch (pattern) {
      case 0: {
        // PATTERN 0: Classic Subway Surfers Tree Trunk Ramp + Rooftop Pollen Line!
        const rampLane = randomLane();
        const others = otherLanes(rampLane);
        const blockerLane = others[Math.floor(Math.random() * others.length)];
        const freeLane = others.find((l) => l !== blockerLane)!;

        const trunkLen = 15;
        obstacles.push(createTreeTrunk('ramp_trunk', rampLane, startZ - trunkLen / 2 - 4, trunkLen));
        obstacles.push(createTreeTrunk('static_trunk', blockerLane, startZ - trunkLen / 2 - 2, trunkLen));

        // Optional second trunk chained right behind on an adjacent lane for roof-to-roof surfing!
        if (Math.random() > 0.3) {
          const nextRoofLane: LaneIndex =
            rampLane === 1 ? (Math.random() > 0.5 ? 0 : 2) : 1;
          obstacles.push(createTreeTrunk('static_trunk', nextRoofLane, startZ - trunkLen - 12, 13));
          addPollenLine(
            collectibles,
            nextRoofLane,
            startZ - trunkLen - 7,
            5,
            2.2,
            DIMENSIONS.TRUNK_TOP_SURFACE + 0.9
          );
          chunkLength = 36;
        } else {
          chunkLength = 29;
        }

        // Guiding pollen up the ramp and along the trunk top!
        addPollenLine(
          collectibles,
          rampLane,
          startZ - 5,
          6,
          2.2,
          DIMENSIONS.TRUNK_TOP_SURFACE + 0.9
        );

        // A deer standing further down the free lane to keep things lively
        obstacles.push(createDeer('deer_static', freeLane, freeLane, startZ - 11));
        break;
      }

      case 1: {
        // PATTERN 1: Forest Deer Herd Encounter (Static + Grazing Deer across lanes, always 1 clean path or jumpable branch)
        const deerLane1 = randomLane();
        const rest = otherLanes(deerLane1);
        const deerLane2 = rest[0];
        const openLane = rest[1];

        obstacles.push(createDeer('deer_static', deerLane1, deerLane1, startZ - 6));
        obstacles.push(createDeer('deer_static', deerLane2, deerLane2, startZ - 15));
        obstacles.push(createLowBranch(openLane, startZ - 10));

        // Arc of golden pollen guiding jump over the mossy branch
        addPollenArc(collectibles, openLane, startZ - 10, 5, 7.5, 1.0, 1.65);
        addPollenLine(collectibles, deerLane1, startZ - 16, 4, 2.2, 1.0);
        chunkLength = 28;
        break;
      }

      case 2: {
        // PATTERN 2: Branch Rhythm — Low Jump Branch & High Dive-Under Overhang!
        const laneA = randomLane();
        const others = otherLanes(laneA);
        const laneB = others[0];
        const laneC = others[1];

        obstacles.push(createLowBranch(laneA, startZ - 6));
        obstacles.push(createHighBranch(laneB, startZ - 6));
        obstacles.push(createTreeTrunk('static_trunk', laneC, startZ - 10, 12));

        // Second wave slightly further ahead
        obstacles.push(createHighBranch(laneA, startZ - 17));
        obstacles.push(createDeer('deer_static', laneB, laneB, startZ - 18));

        addPollenArc(collectibles, laneA, startZ - 6, 5, 7, 1.0, 1.55);
        addPollenLine(collectibles, laneA, startZ - 15, 3, 2.0, 0.55); // low line encouraging dive!
        chunkLength = 30;
        break;
      }

      case 3: {
        // PATTERN 3: Crossing Deer! (A majestic stag darts from one lane to an adjacent lane with amber telegraph!)
        const startLane: LaneIndex = Math.random() > 0.5 ? 0 : 2;
        const targetLane: LaneIndex = 1;
        const safeLane: LaneIndex = startLane === 0 ? 2 : 0;

        obstacles.push(createDeer('deer_crossing', startLane, targetLane, startZ - 10));
        // Put a giant trunk on the starting lane far behind, or a ramp on the safe lane
        obstacles.push(createTreeTrunk('ramp_trunk', safeLane, startZ - 16, 13));

        addPollenLine(collectibles, safeLane, startZ - 5, 5, 2.3, 1.0);
        addPollenLine(
          collectibles,
          safeLane,
          startZ - 11,
          5,
          2.2,
          DIMENSIONS.TRUNK_TOP_SURFACE + 0.9
        );
        chunkLength = 32;
        break;
      }

      case 4: {
        // PATTERN 4: Double Tree Trunk Canyon (narrow woodland corridor with a branch or pollen trail in the open lane)
        const openLane = randomLane();
        const trunkLanes = otherLanes(openLane);

        obstacles.push(createTreeTrunk('static_trunk', trunkLanes[0], startZ - 10, 15));
        obstacles.push(createTreeTrunk('ramp_trunk', trunkLanes[1], startZ - 12, 15));

        if (Math.random() > 0.45) {
          obstacles.push(createHighBranch(openLane, startZ - 11));
          addPollenLine(collectibles, openLane, startZ - 6, 6, 2.0, 0.65);
        } else {
          obstacles.push(createLowBranch(openLane, startZ - 11));
          addPollenArc(collectibles, openLane, startZ - 11, 5, 7.2, 1.0, 1.65);
        }
        chunkLength = 31;
        break;
      }

      case 5: {
        // PATTERN 5: Hurtling Hollow Rolling Log! (Moving subway train equivalent!)
        const movingLane = randomLane();
        const rest = otherLanes(movingLane);
        const staticLane = rest[0];
        const deerLane = rest[1];

        // Spawn moving trunk slightly further back because it travels faster toward the fly
        obstacles.push(createTreeTrunk('moving_trunk', movingLane, startZ - 16, 13));
        obstacles.push(createTreeTrunk('static_trunk', staticLane, startZ - 10, 13));
        obstacles.push(createDeer('deer_static', deerLane, deerLane, startZ - 21));

        addPollenLine(collectibles, deerLane, startZ - 4, 6, 2.1, 1.0);
        chunkLength = 33;
        break;
      }

      default: {
        // PATTERN 6: High-Speed Forest Gauntlet (Moving trunk + Crossing Deer + Ramp Escape)
        const movingLane = randomLane();
        const rest = otherLanes(movingLane);
        const rampLane = rest[0];
        const otherLane = rest[1];

        obstacles.push(createTreeTrunk('moving_trunk', movingLane, startZ - 18, 12));
        obstacles.push(createTreeTrunk('ramp_trunk', rampLane, startZ - 11, 14));
        obstacles.push(createDeer('deer_crossing', otherLane, 1 === otherLane ? rampLane : 1, startZ - 24));

        addPollenLine(
          collectibles,
          rampLane,
          startZ - 6,
          6,
          2.2,
          DIMENSIONS.TRUNK_TOP_SURFACE + 0.9
        );
        chunkLength = 35;
        break;
      }
    }

    // Spawn Speed Flasks regularly every 3rd chunk (2, 5, 8...) across paths or open clearing wings
    if (this.chunksSpawned % 3 === 2) {
      const fLane = randomLane();
      const useClearingWing = Math.random() > 0.45;
      const wingX = useClearingWing ? (Math.random() > 0.5 ? 6.8 : -6.8) : undefined;
      const fY = useClearingWing
        ? 1.2 + (Math.random() > 0.5 ? 0.8 : 0)
        : Math.random() > 0.5
        ? 1.2
        : DIMENSIONS.TRUNK_TOP_SURFACE + 1.05;
      collectibles.push(createCollectible('speed_flask', fLane, fY, startZ - 3, wingX));
    } else if (this.chunksSpawned % 3 === 1) {
      // Other power-ups (Bouclier Luciole / Aimant à Pollen) on chunks 4, 7, 10...
      if (this.chunksSpawned >= 4) {
        const powerKind: CollectibleKind = Math.random() > 0.5 ? 'shield' : 'magnet';
        const pLane = randomLane();
        const pY = Math.random() > 0.5 ? 1.15 : DIMENSIONS.TRUNK_TOP_SURFACE + 1.05;
        collectibles.push(createCollectible(powerKind, pLane, pY, startZ - 3));
      }
    }

    // Occasionally place bonus golden pollen lines or a grazing deer out in the open side clearing
    if (Math.random() > 0.42) {
      const wingSide = Math.random() > 0.5 ? 1 : -1;
      const wingX = wingSide * 6.8;
      for (let i = 0; i < 4; i++) {
        collectibles.push(createCollectible('pollen', wingSide > 0 ? 2 : 0, 1.35 + (i % 2) * 0.45, startZ - 6 - i * 3.0, wingX));
      }
      if (Math.random() > 0.55) {
        const deer = createDeer('deer_static', wingSide > 0 ? 2 : 0, wingSide > 0 ? 2 : 0, startZ - 20);
        deer.mesh.position.x = wingSide * 6.8;
        deer.startX = wingSide * 6.8;
        deer.targetX = wingSide * 6.8;
        obstacles.push(deer);
      }
    }

    // Tighten spacing slightly at higher difficulty while staying fair
    const gap = Math.max(8, 13 - difficulty * 4.5);
    return {
      obstacles,
      collectibles,
      chunkLength: chunkLength + gap,
    };
  }
}
