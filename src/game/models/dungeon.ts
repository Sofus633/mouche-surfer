import * as THREE from 'three';

export const DUNGEON_START_Z = -880;
export const DUNGEON_CORRIDOR_END_Z = -1008;
export const DUNGEON_ARENA_Z = -1040;
export const DUNGEON_HALF_WIDTH = 9.0;
export const DUNGEON_ARENA_RADIUS = 25.5;

export interface DungeonHazard {
  kind: 'portcullis' | 'fire_jet';
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  active: boolean;
}

interface PortcullisEntry {
  group: THREE.Group;
  z: number;
  phase: number;
  bottomY: number;
  height: number;
}

interface FireJetEntry {
  z: number;
  side: -1 | 1; // -1 fires from left wall toward +X, +1 fires from right wall toward -X
  phaseOffset: number;
  flameGroup: THREE.Group;
  telegraphMesh: THREE.Mesh;
  active: boolean;
}

export class LavaDungeon {
  public readonly group = new THREE.Group();
  public readonly centerX: number;

  private elapsed = 0;
  private portcullises: PortcullisEntry[] = [];
  private fireJets: FireJetEntry[] = [];
  private torchFlames: THREE.Mesh[] = [];
  private lavaMats: THREE.MeshStandardMaterial[] = [];
  private entryGate: THREE.Group | null = null;
  private entryGateProgress = 0;

  constructor(centerX: number) {
    this.centerX = centerX;
    this.group.position.set(centerX, 0, 0);

    this.buildEntrancePortal();
    this.buildCorridor();
    this.buildPortcullises();
    this.buildFlameJets();
    this.buildThroneRoom();
  }

  private makeMaterials() {
    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0x261b22,
      roughness: 0.9,
      metalness: 0.08,
    });
    const darkStoneMat = new THREE.MeshStandardMaterial({
      color: 0x171016,
      roughness: 0.94,
      metalness: 0.05,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0x4f3a44,
      roughness: 0.65,
      metalness: 0.35,
    });
    const ironMat = new THREE.MeshStandardMaterial({
      color: 0x2c2f3a,
      roughness: 0.38,
      metalness: 0.85,
    });
    const lavaMat = new THREE.MeshStandardMaterial({
      color: 0xff7b24,
      emissive: 0xff2a00,
      emissiveIntensity: 1.85,
      roughness: 0.25,
    });
    this.lavaMats.push(lavaMat);

    const bannerMat = new THREE.MeshStandardMaterial({
      color: 0xb01b36,
      emissive: 0x3b060e,
      emissiveIntensity: 0.32,
      side: THREE.DoubleSide,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xffd166,
      emissive: 0x704a06,
      emissiveIntensity: 0.38,
      metalness: 0.8,
      roughness: 0.24,
    });

    return { stoneMat, darkStoneMat, trimMat, ironMat, lavaMat, bannerMat, goldMat };
  }

  private addWallTorch(x: number, y: number, z: number, facingX: number): void {
    const holder = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.07, 0.72, 6),
      new THREE.MeshStandardMaterial({ color: 0x2a242b, metalness: 0.7, roughness: 0.45 })
    );
    holder.position.set(x, y, z);
    holder.rotation.z = facingX * 0.35;
    this.group.add(holder);

    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 0.68, 6),
      new THREE.MeshBasicMaterial({ color: 0xff9b24 })
    );
    flame.position.set(x + facingX * 0.16, y + 0.52, z);
    this.group.add(flame);
    this.torchFlames.push(flame);
  }

  private buildEntrancePortal(): void {
    const m = this.makeMaterials();
    const portalZ = DUNGEON_START_Z;

    // Massive obsidian portal pillars framing the dungeon entry
    for (const side of [-1, 1]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(3.2, 13.8, 3.8), m.stoneMat);
      pillar.position.set(side * 10.2, 6.9, portalZ);
      pillar.castShadow = true;
      pillar.receiveShadow = true;
      this.group.add(pillar);

      const slit = new THREE.Mesh(new THREE.BoxGeometry(0.45, 7.6, 3.92), m.lavaMat);
      slit.position.set(side * 10.2, 6.4, portalZ);
      this.group.add(slit);

      // Twin blazing braziers outside the entrance
      const brazier = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 0.75, 1.4, 8), m.ironMat);
      brazier.position.set(side * 7.8, 0.7, portalZ + 3.6);
      this.group.add(brazier);

      const fire = new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.5, 7), m.lavaMat);
      fire.position.set(side * 7.8, 2.55, portalZ + 3.6);
      this.group.add(fire);
      this.torchFlames.push(fire);

      // Royal crimson banners flanking the gate
      const banner = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 5.2), m.bannerMat);
      banner.position.set(side * 10.2, 8.6, portalZ + 2.02);
      this.group.add(banner);
    }

    // Heavy stone arch lintel & glowing lava rune header
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(24.0, 2.9, 4.2), m.darkStoneMat);
    lintel.position.set(0, 12.6, portalZ);
    lintel.castShadow = true;
    this.group.add(lintel);

    const runeBar = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.48, 4.35), m.lavaMat);
    runeBar.position.set(0, 11.4, portalZ);
    this.group.add(runeBar);

    // Overhead gothic battlements & spiked iron archway crown
    for (let i = -5; i <= 5; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.45, 5), m.ironMat);
      spike.rotation.x = Math.PI;
      spike.position.set(i * 1.65, 10.45, portalZ + 1.4);
      this.group.add(spike);
    }
    for (let i = -4; i <= 4; i += 2) {
      const merlon = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.6, 2.6), m.stoneMat);
      merlon.position.set(i * 2.4, 14.8, portalZ);
      this.group.add(merlon);
    }

    // Twin tall outer Castle Gatehouse Watchtowers flanking the entrance portal
    for (const side of [-1, 1]) {
      const tx = side * 14.5;
      const tower = new THREE.Mesh(new THREE.BoxGeometry(4.8, 19.0, 4.8), m.darkStoneMat);
      tower.position.set(tx, 9.5, portalZ + 0.6);
      tower.castShadow = true;
      tower.receiveShadow = true;
      this.group.add(tower);

      const slit = new THREE.Mesh(new THREE.BoxGeometry(0.55, 8.8, 4.94), m.lavaMat);
      slit.position.set(tx, 10.6, portalZ + 0.6);
      this.group.add(slit);

      for (const bx of [-1, 1]) {
        for (const bz of [-1, 1]) {
          const merlon = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.8, 1.3), m.stoneMat);
          merlon.position.set(tx + bx * 1.85, 19.9, portalZ + 0.6 + bz * 1.85);
          this.group.add(merlon);
        }
      }

      const crownFire = new THREE.Mesh(new THREE.ConeGeometry(1.5, 3.8, 7), m.lavaMat);
      crownFire.position.set(tx, 21.0, portalZ + 0.6);
      this.group.add(crownFire);
      this.torchFlames.push(crownFire);
    }

    // Animated Castle Entry Portcullis (starts closed y = 0.2, raises to y = 8.8 during cutscene!)
    const entryGate = new THREE.Group();
    const gateH = 9.2;
    const barCount = 11;
    for (let i = 0; i < barCount; i++) {
      const bx = -7.6 + (i / (barCount - 1)) * 15.2;
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, gateH, 6), m.ironMat);
      bar.position.set(bx, gateH / 2, 0);
      entryGate.add(bar);

      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.78, 5), m.lavaMat);
      spike.rotation.x = Math.PI;
      spike.position.set(bx, 0.05, 0);
      entryGate.add(spike);
    }
    for (const hy of [1.4, 3.8, 6.2, 8.4]) {
      const cross = new THREE.Mesh(new THREE.BoxGeometry(16.2, 0.34, 0.32), m.ironMat);
      cross.position.set(0, hy, 0);
      entryGate.add(cross);
    }
    entryGate.position.set(0, 0.2, portalZ + 1.4);
    this.group.add(entryGate);
    this.entryGate = entryGate;
    this.entryGateProgress = 0;

    // Subtle warm entrance portal point light
    const gateLight = new THREE.PointLight(0xff6b1a, 8, 36, 1.2);
    gateLight.position.set(0, 6.5, portalZ + 4.5);
    this.group.add(gateLight);
  }

  private buildCorridor(): void {
    const m = this.makeMaterials();
    const zStart = DUNGEON_START_Z;
    const zEnd = DUNGEON_CORRIDOR_END_Z;
    const length = zStart - zEnd; // 128
    const midZ = (zStart + zEnd) * 0.5;

    // Raised dark ashlar central bridge (width 12.2)
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.36, length + 8), m.stoneMat);
    bridge.position.set(0, 0.18, midZ);
    bridge.receiveShadow = true;
    this.group.add(bridge);

    // Subtle golden guide trims flanking bridge edges
    for (const side of [-1, 1]) {
      const edge = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.44, length + 8), m.goldMat);
      edge.position.set(side * 6.05, 0.22, midZ);
      this.group.add(edge);

      // Glowing molten lava side canals!
      const canal = new THREE.Mesh(new THREE.PlaneGeometry(3.4, length + 6), m.lavaMat);
      canal.rotation.x = -Math.PI / 2;
      canal.position.set(side * 7.6, 0.08, midZ);
      this.group.add(canal);

      // Tall enclosed dungeon corridor side walls (x = ±9.2)
      const wall = new THREE.Mesh(new THREE.BoxGeometry(1.4, 12.4, length + 2), m.darkStoneMat);
      wall.position.set(side * 9.2, 6.2, midZ);
      wall.receiveShadow = true;
      this.group.add(wall);
    }

    // Enclosed volcanic stone roof (y = 11.8)
    const roof = new THREE.Mesh(new THREE.BoxGeometry(20.0, 1.2, length + 2), m.darkStoneMat);
    roof.position.set(0, 12.0, midZ);
    this.group.add(roof);

    // Vaulted gothic stone rib arches, buttress pillars & wall torches every 16m
    for (let z = zStart - 8; z >= zEnd + 4; z -= 16) {
      for (const side of [-1, 1]) {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.2, 11.8, 1.35), m.stoneMat);
        pillar.position.set(side * 8.45, 5.9, z);
        this.group.add(pillar);

        this.addWallTorch(side * 7.75, 4.4, z, -side);
      }

      const arch = new THREE.Mesh(new THREE.BoxGeometry(17.4, 0.95, 1.35), m.trimMat);
      arch.position.set(0, 11.2, z);
      this.group.add(arch);

      // Soft warm ceiling rib bounce light every 32m
      if (Math.abs(Math.round((zStart - z) / 16)) % 2 === 1) {
        const light = new THREE.PointLight(0xff7728, 4.2, 28, 1.4);
        light.position.set(0, 7.6, z);
        this.group.add(light);
      }
    }
  }

  private buildPortcullises(): void {
    const ironMat = new THREE.MeshStandardMaterial({
      color: 0x353947,
      emissive: 0x1a0c0c,
      emissiveIntensity: 0.25,
      metalness: 0.88,
      roughness: 0.3,
    });
    const glowTipMat = new THREE.MeshStandardMaterial({
      color: 0xff8033,
      emissive: 0xff3b00,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    });

    const specs: Array<{ z: number; phase: number }> = [
      { z: -912, phase: 0 },
      { z: -940, phase: Math.PI },
    ];

    for (const spec of specs) {
      const gate = new THREE.Group();
      const gateHeight = 4.6;
      const barCount = 9;
      for (let i = 0; i < barCount; i++) {
        const bx = -7.2 + (i / (barCount - 1)) * 14.4;
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, gateHeight, 6), ironMat);
        bar.position.set(bx, gateHeight / 2, 0);
        gate.add(bar);

        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.72, 5), glowTipMat);
        spike.rotation.x = Math.PI;
        spike.position.set(bx, 0.05, 0);
        gate.add(spike);
      }

      for (const hy of [0.85, 2.35, 3.85]) {
        const cross = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.26, 0.28), ironMat);
        cross.position.set(0, hy, 0);
        gate.add(cross);
      }

      gate.position.set(0, 2.4, spec.z);
      this.group.add(gate);

      this.portcullises.push({
        group: gate,
        z: spec.z,
        phase: spec.phase,
        bottomY: 2.4,
        height: gateHeight,
      });
    }
  }

  private buildFlameJets(): void {
    const nozzleMat = new THREE.MeshStandardMaterial({
      color: 0x3b2c32,
      metalness: 0.45,
      roughness: 0.6,
    });
    const specs: Array<{ z: number; side: -1 | 1; phaseOffset: number }> = [
      { z: -966, side: -1, phaseOffset: 0 },
      { z: -990, side: 1, phaseOffset: 1.9 },
    ];

    for (const spec of specs) {
      const nozzleX = spec.side * 8.4;
      const nozzle = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.8, 1.5), nozzleMat);
      nozzle.position.set(nozzleX, 3.0, spec.z);
      this.group.add(nozzle);

      // Clear glowing ground telegraph band indicating where the jet erupts!
      const teleMat = new THREE.MeshBasicMaterial({
        color: 0xff8c1a,
        transparent: true,
        opacity: 0.15,
        depthWrite: false,
      });
      const jetSpan = 10.0; // -8.8..+1.2 or -1.2..+8.8
      const jetCenterX = spec.side === -1 ? -3.8 : 3.8;
      const tele = new THREE.Mesh(new THREE.PlaneGeometry(jetSpan, 2.4), teleMat);
      tele.rotation.x = -Math.PI / 2;
      tele.position.set(jetCenterX, 0.4, spec.z);
      this.group.add(tele);

      // Animated jet of volcanic fire (visible when ignited)
      const flameGroup = new THREE.Group();
      flameGroup.position.set(spec.side * 8.0, 3.0, spec.z);
      const fireOuter = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 1.25, jetSpan, 10, 1, false),
        new THREE.MeshBasicMaterial({
          color: 0xff5a1a,
          transparent: true,
          opacity: 0.78,
        })
      );
      fireOuter.rotation.z = spec.side === -1 ? -Math.PI / 2 : Math.PI / 2;
      fireOuter.position.x = -spec.side * (jetSpan / 2);
      flameGroup.add(fireOuter);

      const fireCore = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.72, jetSpan * 0.96, 8, 1, false),
        new THREE.MeshBasicMaterial({
          color: 0xfff08a,
          transparent: true,
          opacity: 0.92,
        })
      );
      fireCore.rotation.z = spec.side === -1 ? -Math.PI / 2 : Math.PI / 2;
      fireCore.position.x = -spec.side * (jetSpan * 0.48);
      flameGroup.add(fireCore);

      flameGroup.visible = false;
      this.group.add(flameGroup);

      this.fireJets.push({
        z: spec.z,
        side: spec.side,
        phaseOffset: spec.phaseOffset,
        flameGroup,
        telegraphMesh: tele,
        active: false,
      });
    }
  }

  private buildThroneRoom(): void {
    const m = this.makeMaterials();
    const az = DUNGEON_ARENA_Z;
    const r = DUNGEON_ARENA_RADIUS; // 25.5
    const wallH = 15.5;

    // Octagonal stone arena floor
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(r + 1.5, r + 1.5, 0.36, 8), m.stoneMat);
    floor.position.set(0, 0.18, az);
    floor.rotation.y = Math.PI / 8;
    floor.receiveShadow = true;
    this.group.add(floor);

    // Outer molten lava moat ring encircling the Throne Room!
    const moat = new THREE.Mesh(new THREE.RingGeometry(r - 3.6, r + 0.6, 24), m.lavaMat);
    moat.rotation.x = -Math.PI / 2;
    moat.position.set(0, 0.38, az);
    this.group.add(moat);

    // 8 grand perimeter walls, buttresses, crimson banners & vaulted ceiling ribs
    const sideLen = 2 * r * Math.tan(Math.PI / 8) + 2.2;
    for (let i = 0; i < 8; i++) {
      // i = 0 faces +Z (corridor entrance doorway at z = DUNGEON_CORRIDOR_END_Z)
      const angle = (i / 8) * Math.PI * 2;
      const wx = Math.sin(angle) * r;
      const wz = az + Math.cos(angle) * r;

      if (i !== 0) {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(sideLen, wallH, 1.8), m.darkStoneMat);
        wall.position.set(wx, wallH / 2, wz);
        wall.rotation.y = angle;
        wall.receiveShadow = true;
        this.group.add(wall);

        const banner = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 7.2), m.bannerMat);
        banner.position.set(Math.sin(angle) * (r - 1.15), 8.2, az + Math.cos(angle) * (r - 1.15));
        banner.rotation.y = angle + Math.PI;
        this.group.add(banner);
      } else {
        // Grand doorway header lintel connecting corridor cleanly
        const header = new THREE.Mesh(new THREE.BoxGeometry(sideLen, 3.8, 2.2), m.darkStoneMat);
        header.position.set(wx, 13.7, wz);
        this.group.add(header);
      }

      // Corner pillar + glowing vaulted rib converging to overhead oculus
      const pAngle = angle + Math.PI / 8;
      const px = Math.sin(pAngle) * (r - 0.3);
      const pz = az + Math.cos(pAngle) * (r - 0.3);
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(2.1, wallH + 0.5, 2.1), m.stoneMat);
      pillar.position.set(px, wallH / 2, pz);
      pillar.rotation.y = pAngle;
      this.group.add(pillar);

      this.addWallTorch(
        Math.sin(pAngle) * (r - 1.8),
        5.5,
        az + Math.cos(pAngle) * (r - 1.8),
        -Math.sin(pAngle)
      );

      // Sloping vaulted arch rib to central ceiling ring
      const rib = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, r * 0.96), m.trimMat);
      rib.position.set(Math.sin(pAngle) * (r * 0.48), wallH + 0.6, az + Math.cos(pAngle) * (r * 0.48));
      rib.rotation.y = pAngle;
      rib.rotation.x = 0.08;
      this.group.add(rib);
    }

    // Enclosed octagonal vaulted roof with glowing central lava-crystal oculus
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(r + 2.4, r + 2.4, 1.2, 8), m.darkStoneMat);
    roof.position.set(0, wallH + 1.0, az);
    roof.rotation.y = Math.PI / 8;
    this.group.add(roof);

    const oculusRing = new THREE.Mesh(new THREE.TorusGeometry(5.6, 0.5, 8, 24), m.goldMat);
    oculusRing.rotation.x = Math.PI / 2;
    oculusRing.position.set(0, wallH + 0.2, az);
    this.group.add(oculusRing);

    const oculusCore = new THREE.Mesh(new THREE.CircleGeometry(5.4, 24), m.lavaMat);
    oculusCore.rotation.x = Math.PI / 2;
    oculusCore.position.set(0, wallH + 0.15, az);
    this.group.add(oculusCore);

    const arenaLight = new THREE.PointLight(0xff8c42, 10, 62, 1.1);
    arenaLight.position.set(0, 12.5, az);
    this.group.add(arenaLight);
  }

  public update(dt: number): void {
    this.elapsed += dt;

    // Gentle molten lava glow pulse
    const lavaPulse = 1.6 + Math.sin(this.elapsed * 3.1) * 0.28;
    for (const lm of this.lavaMats) {
      lm.emissiveIntensity = lavaPulse;
    }

    // Flicker wall torches
    for (let i = 0; i < this.torchFlames.length; i++) {
      const s = 0.88 + Math.sin(this.elapsed * 14 + i * 2.1) * 0.16;
      this.torchFlames[i].scale.set(s, 0.92 + Math.cos(this.elapsed * 11 + i) * 0.18, s);
    }

    // Animate sliding Iron Portcullis gates (bottomY oscillates 0.4..5.4)
    for (const p of this.portcullises) {
      const wave = 0.5 + 0.5 * Math.sin(this.elapsed * 1.45 + p.phase);
      p.bottomY = 0.4 + wave * 5.0;
      p.group.position.y = p.bottomY;
    }

    // Animate alternating Wall Flame Jets (3.8s cycle: 1.2s idle, 1.0s telegraph, 1.6s fire)
    const cycle = 3.8;
    for (const j of this.fireJets) {
      const t = (this.elapsed + j.phaseOffset) % cycle;
      const mat = j.telegraphMesh.material;
      if (t < 1.2) {
        j.active = false;
        j.flameGroup.visible = false;
        if (mat instanceof THREE.MeshBasicMaterial) {
          mat.color.setHex(0xff8c1a);
          mat.opacity = 0.1;
        }
      } else if (t < 2.2) {
        j.active = false;
        j.flameGroup.visible = false;
        if (mat instanceof THREE.MeshBasicMaterial) {
          mat.color.setHex(0xff3b00);
          mat.opacity = 0.4 + 0.35 * Math.sin(this.elapsed * 28);
        }
      } else {
        j.active = true;
        j.flameGroup.visible = true;
        const flicker = 0.9 + Math.sin(this.elapsed * 32) * 0.14;
        j.flameGroup.scale.set(1, flicker, flicker);
        if (mat instanceof THREE.MeshBasicMaterial) {
          mat.color.setHex(0xffe066);
          mat.opacity = 0.72;
        }
      }
    }
  }

  public clampPlayer(
    x: number,
    y: number,
    z: number
  ): { x: number; y: number; z: number; insideDungeon: boolean; inArena: boolean } {
    if (z > DUNGEON_START_Z) {
      return { x, y, z, insideDungeon: false, inArena: false };
    }

    let cx = x;
    let cy = y;
    let cz = z;

    if (z > DUNGEON_CORRIDOR_END_Z) {
      // Corridor
      cx = Math.max(this.centerX - 8.1, Math.min(this.centerX + 8.1, cx));
      cy = Math.max(0.48, Math.min(10.4, cy));
      return { x: cx, y: cy, z: cz, insideDungeon: true, inArena: false };
    }

    // Throne Room arena (keep smooth doorway transition around z = -1008)
    const inDoorway = z > DUNGEON_CORRIDOR_END_Z - 4 && Math.abs(x - this.centerX) < 8.1;
    if (!inDoorway) {
      const dx = cx - this.centerX;
      const dz = cz - DUNGEON_ARENA_Z;
      const dist = Math.hypot(dx, dz);
      const maxR = 24.0;
      if (dist > maxR && dist > 0.001) {
        cx = this.centerX + (dx / dist) * maxR;
        cz = DUNGEON_ARENA_Z + (dz / dist) * maxR;
      }
    }
    cy = Math.max(0.48, Math.min(13.6, cy));
    return { x: cx, y: cy, z: cz, insideDungeon: true, inArena: true };
  }

  public setEntryGateOpen(progress: number): void {
    this.entryGateProgress = Math.max(0, Math.min(1, progress));
    if (this.entryGate) {
      this.entryGate.position.y = 0.2 + this.entryGateProgress * 8.6;
    }
  }

  public isEntryGateOpen(): boolean {
    return this.entryGateProgress >= 0.92;
  }

  public getHazards(): DungeonHazard[] {
    const out: DungeonHazard[] = [];
    for (const p of this.portcullises) {
      out.push({
        kind: 'portcullis',
        minX: this.centerX - 8.0,
        maxX: this.centerX + 8.0,
        minY: p.bottomY,
        maxY: p.bottomY + p.height,
        minZ: p.z - 0.65,
        maxZ: p.z + 0.65,
        active: true,
      });
    }
    for (const j of this.fireJets) {
      out.push({
        kind: 'fire_jet',
        minX: this.centerX + (j.side === -1 ? -8.8 : -1.2),
        maxX: this.centerX + (j.side === -1 ? 1.2 : 8.8),
        minY: 1.6,
        maxY: 4.4,
        minZ: j.z - 1.2,
        maxZ: j.z + 1.2,
        active: j.active,
      });
    }
    return out;
  }
}
