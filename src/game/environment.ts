import * as THREE from 'three';
import { LANE_WIDTH, WORLD } from './constants';
import { getTextures } from './textures';

export class ForestEnvironment {
  public readonly group = new THREE.Group();
  private segments: THREE.Group[] = [];
  private fireflies!: THREE.Points;
  private fireflyBasePos!: Float32Array;
  private fireflyPhases!: Float32Array;
  private elapsed = 0;

  // Shared materials for performance
  private barkMat: THREE.MeshStandardMaterial;
  private darkPineMat: THREE.MeshStandardMaterial;
  private deepLeafMat: THREE.MeshStandardMaterial;
  private fernMat: THREE.MeshStandardMaterial;
  private rockMat: THREE.MeshStandardMaterial;
  private mushroomStemMat: THREE.MeshStandardMaterial;
  private mushroomGlowMat: THREE.MeshStandardMaterial;
  private mushroomCyanMat: THREE.MeshStandardMaterial;

  constructor() {
    const tex = getTextures();

    this.barkMat = new THREE.MeshStandardMaterial({
      map: tex.bark,
      roughness: 0.94,
      metalness: 0.02,
      color: 0x7c6454,
    });
    this.darkPineMat = new THREE.MeshStandardMaterial({
      color: 0x10251b,
      roughness: 0.92,
      flatShading: true,
    });
    this.deepLeafMat = new THREE.MeshStandardMaterial({
      color: 0x153022,
      roughness: 0.9,
      flatShading: true,
    });
    this.fernMat = new THREE.MeshStandardMaterial({
      color: 0x1d4728,
      roughness: 0.85,
      side: THREE.DoubleSide,
    });
    this.rockMat = new THREE.MeshStandardMaterial({
      color: 0x26312d,
      roughness: 0.95,
      flatShading: true,
    });
    this.mushroomStemMat = new THREE.MeshStandardMaterial({
      color: 0xc9d7c5,
      roughness: 0.7,
    });
    this.mushroomGlowMat = new THREE.MeshStandardMaterial({
      color: 0x58e2a0,
      emissive: 0x28b878,
      emissiveIntensity: 1.35,
      roughness: 0.4,
    });
    this.mushroomCyanMat = new THREE.MeshStandardMaterial({
      color: 0x62cfff,
      emissive: 0x2482c8,
      emissiveIntensity: 1.25,
      roughness: 0.4,
    });

    this.buildSegments();
    this.buildFireflies();
    this.buildMoonAndMist();
  }

  private buildSegments(): void {
    const tex = getTextures();
    const roadGeo = new THREE.PlaneGeometry(WORLD.ROAD_WIDTH, WORLD.SEGMENT_LENGTH);
    const roadMat = new THREE.MeshStandardMaterial({
      map: tex.ground,
      roughness: 0.95,
      metalness: 0.0,
    });

    const forestFloorGeo = new THREE.PlaneGeometry(64, WORLD.SEGMENT_LENGTH);
    const forestFloorMat = new THREE.MeshStandardMaterial({
      color: 0x0b1611,
      roughness: 1.0,
    });

    // Subtle glowing spore-line guides along the two lane dividers for crystal-clear 3-path readability
    const dividerGeo = new THREE.PlaneGeometry(0.14, WORLD.SEGMENT_LENGTH);
    const dividerMat = new THREE.MeshStandardMaterial({
      color: 0x2d5e3a,
      emissive: 0x163c24,
      emissiveIntensity: 0.55,
      roughness: 0.85,
    });

    const edgeRootGeo = new THREE.CylinderGeometry(0.28, 0.34, WORLD.SEGMENT_LENGTH, 6);

    for (let i = 0; i < WORLD.SEGMENT_COUNT; i++) {
      const seg = new THREE.Group();
      seg.position.z = 16 - i * WORLD.SEGMENT_LENGTH;

      // Main 3-lane woodland ground
      const road = new THREE.Mesh(roadGeo, roadMat);
      road.rotation.x = -Math.PI / 2;
      road.receiveShadow = true;
      seg.add(road);

      // Extended outer dark forest floor
      const leftFloor = new THREE.Mesh(forestFloorGeo, forestFloorMat);
      leftFloor.rotation.x = -Math.PI / 2;
      leftFloor.position.set(-WORLD.ROAD_WIDTH / 2 - 32, -0.04, 0);
      seg.add(leftFloor);

      const rightFloor = new THREE.Mesh(forestFloorGeo, forestFloorMat);
      rightFloor.rotation.x = -Math.PI / 2;
      rightFloor.position.set(WORLD.ROAD_WIDTH / 2 + 32, -0.04, 0);
      seg.add(rightFloor);

      // Subtle mossy lane separators between left/center and center/right paths
      for (const side of [-1, 1]) {
        const div = new THREE.Mesh(dividerGeo, dividerMat);
        div.rotation.x = -Math.PI / 2;
        div.position.set((side * LANE_WIDTH) / 2, 0.015, 0);
        seg.add(div);

        // Fallen mossy root curbs lining outer road borders
        const curb = new THREE.Mesh(edgeRootGeo, this.barkMat);
        curb.rotation.x = Math.PI / 2;
        curb.position.set(side * (WORLD.ROAD_WIDTH / 2 + 0.2), 0.1, 0);
        seg.add(curb);
      }

      // Populate dense trees, bushes, rocks, ferns, bioluminescent mushrooms, and canopy arches
      this.populateForestProps(seg, i);

      this.segments.push(seg);
      this.group.add(seg);
    }
  }

  private populateForestProps(seg: THREE.Group, seedIndex: number): void {
    const halfRoad = WORLD.ROAD_WIDTH / 2;

    // Dense tree rows on both sides
    const treesPerSide = 8;
    for (let side of [-1, 1]) {
      for (let t = 0; t < treesPerSide; t++) {
        const z = -WORLD.SEGMENT_LENGTH / 2 + (t + 0.5) * (WORLD.SEGMENT_LENGTH / treesPerSide) + (Math.random() - 0.5) * 2.2;
        const distFromEdge = 2.4 + Math.random() * 14;
        const x = side * (halfRoad + distFromEdge);
        const tree = this.createForestTree(distFromEdge < 5.5);
        tree.position.set(x, 0, z);
        tree.rotation.y = Math.random() * Math.PI * 2;
        const scale = 0.85 + Math.random() * 0.75;
        tree.scale.setScalar(scale);
        seg.add(tree);
      }

      // Second deeper row of giant dark silhouettes for thick forest depth
      for (let d = 0; d < 4; d++) {
        const z = (Math.random() - 0.5) * WORLD.SEGMENT_LENGTH;
        const x = side * (halfRoad + 16 + Math.random() * 16);
        const giant = this.createForestTree(false);
        giant.position.set(x, 0, z);
        giant.scale.setScalar(1.5 + Math.random() * 0.8);
        seg.add(giant);
      }

      // Undergrowth ferns & mossy boulders near the trail edge
      for (let f = 0; f < 6; f++) {
        const z = (Math.random() - 0.5) * WORLD.SEGMENT_LENGTH;
        const x = side * (halfRoad + 0.7 + Math.random() * 2.8);
        const fern = this.createFernCluster();
        fern.position.set(x, 0, z);
        fern.rotation.y = Math.random() * Math.PI * 2;
        seg.add(fern);
      }

      // Bioluminescent mushroom clusters along the mossy edge (adds magical dark-forest depth & lane framing!)
      for (let m = 0; m < 2; m++) {
        const z = -WORLD.SEGMENT_LENGTH * 0.35 + m * (WORLD.SEGMENT_LENGTH * 0.65) + (Math.random() - 0.5) * 4;
        const x = side * (halfRoad + 0.55 + Math.random() * 1.1);
        const mushrooms = this.createMushroomCluster((seedIndex + m + (side > 0 ? 1 : 0)) % 3 === 0);
        mushrooms.position.set(x, 0, z);
        seg.add(mushrooms);
      }

      // Occasional mossy rock
      const rock = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.65 + Math.random() * 0.5, 0),
        this.rockMat
      );
      rock.scale.set(1.3, 0.7, 1.1);
      rock.position.set(
        side * (halfRoad + 1.1 + Math.random() * 2.2),
        0.25,
        (Math.random() - 0.5) * WORLD.SEGMENT_LENGTH
      );
      rock.rotation.set(Math.random(), Math.random(), Math.random());
      seg.add(rock);
    }

    // Sparse, very high overarching canopy boughs so the moonlit twilight sky feels wide open
    if (seedIndex % 2 === 0) {
      const arch = this.createCanopyArch();
      arch.position.set(0, 0, 0);
      seg.add(arch);
    }

    // Subtle moonlight god-ray shaft filtering through canopy once per segment
    if (seedIndex % 2 === 0) {
      const rayGeo = new THREE.ConeGeometry(3.2, 16, 12, 1, true);
      const rayMat = new THREE.MeshBasicMaterial({
        color: 0x7cb8cc,
        transparent: true,
        opacity: 0.032,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      });
      const ray = new THREE.Mesh(rayGeo, rayMat);
      ray.position.set((Math.random() - 0.5) * 4, 7.2, (Math.random() - 0.5) * 10);
      ray.rotation.z = 0.28;
      ray.rotation.x = 0.08;
      seg.add(ray);
    }
  }

  private createForestTree(isNearEdge: boolean): THREE.Group {
    const g = new THREE.Group();
    const isPine = Math.random() > 0.35;

    const trunkH = isPine ? 11 + Math.random() * 4 : 9 + Math.random() * 4;
    const trunkR = 0.42 + Math.random() * 0.35;
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(trunkR * 0.62, trunkR * 1.15, trunkH, 7),
      this.barkMat
    );
    trunk.position.y = trunkH / 2;
    if (isNearEdge) {
      trunk.castShadow = true;
    }
    g.add(trunk);

    // Flared roots at base
    for (let r = 0; r < 3; r++) {
      const angle = (r / 3) * Math.PI * 2 + Math.random() * 0.5;
      const root = new THREE.Mesh(
        new THREE.ConeGeometry(trunkR * 0.55, 1.5, 5),
        this.barkMat
      );
      root.position.set(Math.cos(angle) * trunkR * 0.8, 0.45, Math.sin(angle) * trunkR * 0.8);
      root.rotation.z = -Math.cos(angle) * 0.65;
      root.rotation.x = Math.sin(angle) * 0.65;
      g.add(root);
    }

    if (isPine) {
      const tiers = 4;
      for (let i = 0; i < tiers; i++) {
        const coneR = 3.1 - i * 0.55;
        const coneH = 3.8 - i * 0.35;
        const foliage = new THREE.Mesh(
          new THREE.ConeGeometry(coneR, coneH, 7),
          i % 2 === 0 ? this.darkPineMat : this.deepLeafMat
        );
        foliage.position.y = trunkH * 0.42 + i * 2.1;
        foliage.rotation.y = i * 0.7;
        g.add(foliage);
      }
    } else {
      // Twisted dark oak canopy clusters
      for (let c = 0; c < 4; c++) {
        const puff = new THREE.Mesh(
          new THREE.DodecahedronGeometry(2.0 + Math.random() * 1.2, 0),
          c % 2 === 0 ? this.deepLeafMat : this.darkPineMat
        );
        puff.position.set(
          (Math.random() - 0.5) * 2.6,
          trunkH - 0.5 + (Math.random() - 0.3) * 1.8,
          (Math.random() - 0.5) * 2.6
        );
        puff.scale.y = 0.72;
        g.add(puff);
      }
    }

    return g;
  }

  private createCanopyArch(): THREE.Group {
    const g = new THREE.Group();
    // Very high sparse bough arching over the wide clearing at y ~ 15.5..18.5
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-15, 8.8, 0),
      new THREE.Vector3(-7.5, 16.0, 0.5),
      new THREE.Vector3(0, 18.4, -0.4),
      new THREE.Vector3(7.5, 15.8, 0.4),
      new THREE.Vector3(15, 8.6, 0),
    ]);
    const boughGeo = new THREE.TubeGeometry(curve, 14, 0.42, 6, false);
    const bough = new THREE.Mesh(boughGeo, this.barkMat);
    g.add(bough);

    // Leaf clusters hanging along the upper canopy arch
    const leafPositions = [
      [-10.2, 14.5, 0.3],
      [-3.5, 18.0, -0.2],
      [3.8, 17.8, 0.4],
      [10.0, 14.2, -0.2],
    ];
    for (const [lx, ly, lz] of leafPositions) {
      const clump = new THREE.Mesh(
        new THREE.DodecahedronGeometry(2.1 + Math.random() * 0.7, 0),
        this.darkPineMat
      );
      clump.position.set(lx, ly, lz);
      clump.scale.set(1.3, 0.65, 1.1);
      g.add(clump);
    }

    return g;
  }

  private createFernCluster(): THREE.Group {
    const g = new THREE.Group();
    const bladeGeo = new THREE.ConeGeometry(0.22, 1.25, 3);
    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2 + Math.random() * 0.4;
      const blade = new THREE.Mesh(bladeGeo, this.fernMat);
      blade.position.set(Math.cos(angle) * 0.25, 0.38, Math.sin(angle) * 0.25);
      blade.rotation.z = -Math.cos(angle) * 0.85;
      blade.rotation.x = Math.sin(angle) * 0.85;
      g.add(blade);
    }
    return g;
  }

  private createMushroomCluster(isCyan: boolean): THREE.Group {
    const g = new THREE.Group();
    const capMat = isCyan ? this.mushroomCyanMat : this.mushroomGlowMat;
    const count = 3;
    for (let i = 0; i < count; i++) {
      const s = 0.55 + Math.random() * 0.6;
      const m = new THREE.Group();
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05 * s, 0.08 * s, 0.36 * s, 6),
        this.mushroomStemMat
      );
      stem.position.y = 0.18 * s;
      m.add(stem);

      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(0.22 * s, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.58),
        capMat
      );
      cap.position.y = 0.34 * s;
      m.add(cap);

      m.position.set((Math.random() - 0.5) * 0.55, 0, (Math.random() - 0.5) * 0.55);
      m.rotation.z = (Math.random() - 0.5) * 0.25;
      g.add(m);
    }
    return g;
  }

  private buildFireflies(): void {
    const count = 160;
    const positions = new Float32Array(count * 3);
    this.fireflyBasePos = new Float32Array(count * 3);
    this.fireflyPhases = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const x = (Math.random() - 0.5) * 40;
      const y = 0.8 + Math.random() * 9.5;
      const z = 12 - Math.random() * 115;
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
      this.fireflyBasePos[i * 3] = x;
      this.fireflyBasePos[i * 3 + 1] = y;
      this.fireflyBasePos[i * 3 + 2] = z;
      this.fireflyPhases[i] = Math.random() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const mat = new THREE.PointsMaterial({
      map: getTextures().firefly,
      size: 0.52,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.fireflies = new THREE.Points(geo, mat);
    this.group.add(this.fireflies);
  }

  private buildMoonAndMist(): void {
    // Pale twilight moon peeking through high dark forest canopy in the distance
    const moon = new THREE.Mesh(
      new THREE.CircleGeometry(7.5, 24),
      new THREE.MeshBasicMaterial({
        color: 0xcbe8e2,
        fog: false,
        transparent: true,
        opacity: 0.72,
      })
    );
    moon.position.set(16, 36, -135);
    this.group.add(moon);

    const halo = new THREE.Mesh(
      new THREE.CircleGeometry(18, 24),
      new THREE.MeshBasicMaterial({
        color: 0x3a6e75,
        fog: false,
        transparent: true,
        opacity: 0.22,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    halo.position.set(16, 36, -136);
    this.group.add(halo);
  }

  public update(dt: number, speed: number): void {
    this.elapsed += dt;
    const totalLength = WORLD.SEGMENT_LENGTH * WORLD.SEGMENT_COUNT;

    for (const seg of this.segments) {
      seg.position.z += speed * dt;
      if (seg.position.z > WORLD.SEGMENT_LENGTH + 10) {
        seg.position.z -= totalLength;
      }
    }

    // Animate fireflies drifting & recycling
    const posAttr = this.fireflies.geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    const count = arr.length / 3;

    for (let i = 0; i < count; i++) {
      const idx = i * 3;
      this.fireflyBasePos[idx + 2] += speed * dt * 0.72;
      if (this.fireflyBasePos[idx + 2] > 14) {
        this.fireflyBasePos[idx + 2] -= 115;
        this.fireflyBasePos[idx] = (Math.random() - 0.5) * 40;
      }

      const phase = this.fireflyPhases[i];
      arr[idx] = this.fireflyBasePos[idx] + Math.sin(this.elapsed * 1.4 + phase) * 0.55;
      arr[idx + 1] = this.fireflyBasePos[idx + 1] + Math.cos(this.elapsed * 1.9 + phase) * 0.35;
      arr[idx + 2] = this.fireflyBasePos[idx + 2];
    }
    posAttr.needsUpdate = true;
  }
}
