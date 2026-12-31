import * as THREE from 'three';

interface TrappedMiniFly {
  group: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
  baseAngle: number;
  baseY: number;
  phase: number;
  freeOffset: THREE.Vector3;
}

interface BossOrb {
  mesh: THREE.Group;
  vx: number;
  vz: number;
  age: number;
}

interface BossAttackCrystal {
  group: THREE.Group;
  angle: number;
  baseY: number;
  respawnTimer: number;
}

export class MamaSanctuary {
  public readonly group = new THREE.Group();
  public readonly x: number;
  public readonly z: number;
  public isOpened = false;
  public maxHp = 100;
  public hp = 100;
  public isDefeated = false;

  private readonly facingYaw: number;
  private doorPivot = new THREE.Group();
  private wallGroup = new THREE.Group();
  private keySocketMesh!: THREE.Mesh;
  private keyInsertedObj = new THREE.Group();
  private medallionSockets: THREE.Mesh[] = [];
  private medallionInsertedObjs: THREE.Group[] = [];
  private trappedFlies: TrappedMiniFly[] = [];
  private beaconMesh!: THREE.Mesh;
  private victoryBeam!: THREE.Mesh;

  private mamaPivot = new THREE.Group();
  private mamaBody = new THREE.Group();
  private mamaLegs: Array<{ hip: THREE.Group; side: number; index: number; baseYaw: number }> = [];
  private mamaAngle = 0;

  private bossOrbs: BossOrb[] = [];
  private bossAttackOrbs: BossAttackCrystal[] = [];
  private strikeBeams: Array<{ mesh: THREE.Mesh; life: number }> = [];
  private orbFireTimer = 1.8;
  private hitFlashTimer = 0;

  private elapsed = 0;
  private openProgress = 0;

  constructor(x: number, z: number, facingYaw: number) {
    this.x = x;
    this.z = z;
    this.facingYaw = facingYaw;

    this.group.position.set(x, 0, z);
    // Face back toward the approaching player
    this.group.rotation.y = facingYaw + Math.PI;

    this.buildCastleFortress();
    this.buildCage();
    this.buildLockWall();
    this.buildTrappedFlies();
    this.buildBeacon();
    this.buildMamaTarantula();
    this.buildBossAttackCrystals();
  }

  private buildCastleFortress(): void {
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x2a1c24, roughness: 0.88 });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0xffd166,
      emissive: 0x704b08,
      emissiveIntensity: 0.35,
      metalness: 0.65,
      roughness: 0.28,
    });
    const lavaMat = new THREE.MeshStandardMaterial({
      color: 0xff6b1a,
      emissive: 0xff3b00,
      emissiveIntensity: 1.8,
      roughness: 0.25,
    });
    const bannerMat = new THREE.MeshStandardMaterial({
      color: 0xb81d38,
      emissive: 0x450610,
      emissiveIntensity: 0.3,
      side: THREE.DoubleSide,
    });

    // Expanded fortress courtyard stone platform
    const base = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.8, 0.48, 28), stoneMat);
    base.position.y = 0.24;
    base.receiveShadow = true;
    this.group.add(base);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(7.2, 0.16, 8, 36), trimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.46;
    this.group.add(rim);

    // Glowing molten lava moat encircling the castle fortress!
    const lavaMoat = new THREE.Mesh(new THREE.TorusGeometry(7.75, 0.55, 10, 40), lavaMat);
    lavaMoat.rotation.x = Math.PI / 2;
    lavaMoat.position.y = 0.16;
    this.group.add(lavaMoat);

    // 4 tall Castle Corner Watchtowers with battlements & blazing flame braziers
    const corners: [number, number][] = [
      [-5.8, -5.8],
      [5.8, -5.8],
      [-5.8, 5.8],
      [5.8, 5.8],
    ];
    for (const [cx, cz] of corners) {
      const tower = new THREE.Mesh(new THREE.BoxGeometry(2.1, 9.2, 2.1), stoneMat);
      tower.position.set(cx, 4.6, cz);
      tower.castShadow = true;
      tower.receiveShadow = true;
      this.group.add(tower);

      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.95, 0.62), stoneMat);
          merlon.position.set(cx + sx * 0.78, 9.6, cz + sz * 0.78);
          this.group.add(merlon);
        }
      }

      const slit = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.4, 2.16), lavaMat);
      slit.position.set(cx, 5.2, cz);
      this.group.add(slit);

      const brazierFlame = new THREE.Mesh(new THREE.ConeGeometry(0.85, 2.3, 6), lavaMat);
      brazierFlame.position.set(cx, 10.3, cz);
      this.group.add(brazierFlame);
    }

    // Royal crimson-gold banners flanking the Artifact Lock Wall
    for (const side of [-1, 1]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 5.6, 6), trimMat);
      pole.position.set(side * 3.85, 2.8, 5.1);
      this.group.add(pole);

      const banner = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.6), bannerMat);
      banner.position.set(side * 3.85, 3.9, 5.2);
      this.group.add(banner);
    }
  }

  private buildCage(): void {
    const ironMat = new THREE.MeshStandardMaterial({
      color: 0x262936,
      metalness: 0.8,
      roughness: 0.32,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xffd86b,
      emissive: 0x6e4a0a,
      emissiveIntensity: 0.35,
      metalness: 0.85,
      roughness: 0.22,
    });

    const r = 3.5;
    const h = 4.6;

    const bottomRing = new THREE.Mesh(new THREE.TorusGeometry(r, 0.14, 10, 28), ironMat);
    bottomRing.rotation.x = Math.PI / 2;
    bottomRing.position.y = 0.56;
    this.group.add(bottomRing);

    const topRing = new THREE.Mesh(new THREE.TorusGeometry(r, 0.16, 10, 28), goldMat);
    topRing.rotation.x = Math.PI / 2;
    topRing.position.y = h;
    this.group.add(topRing);

    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(r, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.48),
      new THREE.MeshStandardMaterial({
        color: 0x38324a,
        metalness: 0.72,
        roughness: 0.38,
        wireframe: true,
      })
    );
    dome.position.y = h;
    dome.scale.y = 0.62;
    this.group.add(dome);

    const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), goldMat);
    finial.position.y = h + r * 0.62 + 0.35;
    this.group.add(finial);

    const barGeo = new THREE.CylinderGeometry(0.085, 0.085, h - 0.5, 7);
    const barCount = 16;
    for (let i = 0; i < barCount; i++) {
      const a = (i / barCount) * Math.PI * 2;
      const normA = Math.atan2(Math.sin(a), Math.cos(a));
      if (Math.abs(normA) < 0.42) continue;
      const bar = new THREE.Mesh(barGeo, ironMat);
      bar.position.set(Math.sin(a) * r, 0.56 + (h - 0.5) / 2, Math.cos(a) * r);
      bar.castShadow = true;
      this.group.add(bar);
    }

    this.doorPivot.position.set(-1.35, 0.56, r);
    const doorBarGeo = new THREE.CylinderGeometry(0.08, 0.08, 3.85, 6);
    for (let i = 0; i <= 4; i++) {
      const dBar = new THREE.Mesh(doorBarGeo, i === 2 ? goldMat : ironMat);
      dBar.position.set(i * 0.67, 1.92, 0);
      this.doorPivot.add(dBar);
    }
    const doorTop = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.18, 0.18), goldMat);
    doorTop.position.set(1.34, 3.85, 0);
    this.doorPivot.add(doorTop);
    this.group.add(this.doorPivot);
  }

  private buildLockWall(): void {
    this.wallGroup.position.set(0, 0, 5.1);
    this.group.add(this.wallGroup);

    const wallMat = new THREE.MeshStandardMaterial({ color: 0x3b2638, roughness: 0.72 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xffd86b, metalness: 0.75, roughness: 0.25 });

    const slab = new THREE.Mesh(new THREE.BoxGeometry(5.8, 3.4, 0.65), wallMat);
    slab.position.y = 1.9;
    slab.castShadow = true;
    slab.receiveShadow = true;
    this.wallGroup.add(slab);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(6.3, 0.32, 0.9), trimMat);
    cap.position.y = 3.68;
    this.wallGroup.add(cap);

    this.keySocketMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.45, 0.2, 16),
      new THREE.MeshStandardMaterial({
        color: 0x1a1524,
        emissive: 0x6b4e00,
        emissiveIntensity: 0.5,
      })
    );
    this.keySocketMesh.rotation.x = Math.PI / 2;
    this.keySocketMesh.position.set(0, 2.38, 0.36);
    this.wallGroup.add(this.keySocketMesh);

    const keyMat = new THREE.MeshStandardMaterial({
      color: 0xffe066,
      emissive: 0xffb300,
      emissiveIntensity: 1.5,
      metalness: 0.85,
      roughness: 0.16,
    });
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.08, 8, 16), keyMat);
    bow.position.set(0, 0.28, 0);
    this.keyInsertedObj.add(bow);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.58, 8), keyMat);
    shaft.position.set(0, -0.18, 0);
    this.keyInsertedObj.add(shaft);
    this.keyInsertedObj.position.set(0, 2.38, 0.52);
    this.keyInsertedObj.visible = false;
    this.wallGroup.add(this.keyInsertedObj);

    const medColors = [0x5ef2a5, 0xffb833, 0x6ee7ff];
    const medX = [-1.75, 0, 1.75];
    const medY = [1.28, 1.08, 1.28];
    for (let i = 0; i < 3; i++) {
      const socket = new THREE.Mesh(
        new THREE.TorusGeometry(0.46, 0.09, 8, 18),
        new THREE.MeshStandardMaterial({
          color: 0x262030,
          emissive: medColors[i],
          emissiveIntensity: 0.25,
        })
      );
      socket.position.set(medX[i], medY[i], 0.36);
      this.wallGroup.add(socket);
      this.medallionSockets.push(socket);

      const medGroup = new THREE.Group();
      const disc = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.42, 0.16, 18),
        new THREE.MeshStandardMaterial({
          color: medColors[i],
          emissive: medColors[i],
          emissiveIntensity: 1.45,
          metalness: 0.65,
          roughness: 0.18,
        })
      );
      disc.rotation.x = Math.PI / 2;
      medGroup.add(disc);
      medGroup.position.set(medX[i], medY[i], 0.44);
      medGroup.visible = false;
      this.wallGroup.add(medGroup);
      this.medallionInsertedObjs.push(medGroup);
    }

    // Golden Artifact Victory Beam (visible once opened)
    this.victoryBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.4, 2.8, 16, 14, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xfff08a,
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.victoryBeam.rotation.x = Math.PI / 2;
    this.victoryBeam.position.set(0, 2.3, -2.2);
    this.victoryBeam.visible = false;
    this.wallGroup.add(this.victoryBeam);
  }

  private buildTrappedFlies(): void {
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x2ed8a7,
      emissive: 0x115e49,
      emissiveIntensity: 0.45,
      metalness: 0.72,
      roughness: 0.22,
    });
    const wingMat = new THREE.MeshBasicMaterial({
      color: 0xe6fff9,
      transparent: true,
      opacity: 0.7,
      side: THREE.DoubleSide,
    });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff4757 });

    for (let i = 0; i < 5; i++) {
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), bodyMat);
      body.scale.set(0.9, 0.85, 1.25);
      g.add(body);

      for (const side of [-1, 1]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), eyeMat);
        eye.position.set(side * 0.11, 0.06, -0.22);
        g.add(eye);
      }

      const lw = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.2), wingMat);
      lw.position.set(-0.22, 0.16, 0);
      lw.rotation.x = -Math.PI / 2;
      g.add(lw);

      const rw = lw.clone();
      rw.position.x = 0.22;
      g.add(rw);

      const baseAngle = (i / 5) * Math.PI * 2;
      const baseY = 1.6 + (i % 3) * 0.72;
      g.position.set(Math.cos(baseAngle) * 1.4, baseY, Math.sin(baseAngle) * 1.4);
      this.group.add(g);
      this.trappedFlies.push({
        group: g,
        leftWing: lw,
        rightWing: rw,
        baseAngle,
        baseY,
        phase: i * 1.3,
        freeOffset: new THREE.Vector3(
          Math.cos(baseAngle) * 1.2,
          0,
          Math.sin(baseAngle) * 1.2
        ),
      });
    }
  }

  private buildBeacon(): void {
    const geo = new THREE.CylinderGeometry(0.6, 2.4, 65, 16, 1, true);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xff6b2b,
      transparent: true,
      opacity: 0.25,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.beaconMesh = new THREE.Mesh(geo, mat);
    this.beaconMesh.position.y = 32.5;
    this.group.add(this.beaconMesh);
  }

  private buildMamaTarantula(): void {
    // La Reine Maman Mygale — Final Boss (2.35x scale, ornate golden-ruby crown!)
    this.mamaPivot.add(this.mamaBody);
    this.mamaPivot.scale.setScalar(2.35);

    const furDarkMat = new THREE.MeshStandardMaterial({ color: 0x261120, roughness: 0.88 });
    const furPlumMat = new THREE.MeshStandardMaterial({ color: 0x6b1d45, roughness: 0.82 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0xff6b2b, roughness: 0.65 });
    const eyeMat = new THREE.MeshStandardMaterial({
      color: 0xffe46b,
      emissive: 0xff4500,
      emissiveIntensity: 1.75,
      roughness: 0.08,
    });
    const crownGoldMat = new THREE.MeshStandardMaterial({
      color: 0xffd54f,
      emissive: 0x9c6b08,
      emissiveIntensity: 0.65,
      metalness: 0.92,
      roughness: 0.14,
    });
    const rubyMat = new THREE.MeshStandardMaterial({
      color: 0xff2955,
      emissive: 0x9c0020,
      emissiveIntensity: 0.9,
      roughness: 0.15,
    });

    const abd = new THREE.Mesh(new THREE.SphereGeometry(0.95, 16, 12), furDarkMat);
    abd.scale.set(1.12, 0.94, 1.18);
    abd.position.set(0, 1.0, 0.9);
    abd.castShadow = true;
    this.mamaBody.add(abd);

    for (let i = 0; i < 3; i++) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.86 - i * 0.12, 0.11, 8, 18), stripeMat);
      band.position.set(0, 1.02, 0.58 + i * 0.34);
      this.mamaBody.add(band);
    }

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.76, 16, 12), furPlumMat);
    head.position.set(0, 0.98, -0.35);
    head.castShadow = true;
    this.mamaBody.add(head);

    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.21, 10, 10), eyeMat);
      eye.position.set(side * 0.25, 1.08, -0.98);
      this.mamaBody.add(eye);

      const sEye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), eyeMat);
      sEye.position.set(side * 0.52, 1.08, -0.84);
      this.mamaBody.add(sEye);
    }

    // Tall Royal Golden-Ruby Queen Crown
    const crown = new THREE.Group();
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.52, 0.34, 16), crownGoldMat);
    band.position.y = 0.17;
    crown.add(band);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.5, 5), crownGoldMat);
      spike.position.set(Math.cos(a) * 0.52, 0.52, Math.sin(a) * 0.52);
      crown.add(spike);
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), rubyMat);
      gem.position.set(Math.cos(a) * 0.58, 0.2, Math.sin(a) * 0.58);
      crown.add(gem);
    }
    crown.position.set(0, 1.64, -0.32);
    this.mamaBody.add(crown);

    const legGeo = new THREE.CapsuleGeometry(0.11, 0.85, 5, 6);
    const zOff = [-0.55, -0.22, 0.12, 0.45];
    const yaws = [0.68, 0.24, -0.2, -0.65];
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const hip = new THREE.Group();
        hip.position.set(side * 0.62, 0.85, zOff[i]);
        hip.rotation.y = side * yaws[i];
        const leg = new THREE.Mesh(legGeo, furDarkMat);
        leg.position.set(side * 0.55, -0.22, 0);
        leg.rotation.z = side * 0.48;
        leg.castShadow = true;
        hip.add(leg);
        this.mamaBody.add(hip);
        this.mamaLegs.push({ hip, side, index: i, baseYaw: side * yaws[i] });
      }
    }

    this.group.add(this.mamaPivot);
  }

  private spawnBossOrb(): void {
    const orbGroup = new THREE.Group();
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 12, 10),
      new THREE.MeshStandardMaterial({
        color: 0xff6b2b,
        emissive: 0xff2200,
        emissiveIntensity: 1.9,
        roughness: 0.2,
      })
    );
    orbGroup.add(core);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.82, 0.08, 8, 18),
      new THREE.MeshBasicMaterial({ color: 0xff80ff, transparent: true, opacity: 0.9 })
    );
    orbGroup.add(ring);

    const mx = this.mamaPivot.position.x;
    const mz = this.mamaPivot.position.z;
    orbGroup.position.set(mx, 2.1, mz);

    const dirX = Math.cos(this.mamaAngle);
    const dirZ = Math.sin(this.mamaAngle);
    this.group.add(orbGroup);
    this.bossOrbs.push({
      mesh: orbGroup,
      vx: dirX * 11.0,
      vz: dirZ * 11.0,
      age: 0,
    });
  }

  private buildBossAttackCrystals(): void {
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0xffe46b,
      emissive: 0xffb300,
      emissiveIntensity: 1.8,
      metalness: 0.72,
      roughness: 0.14,
    });
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xfff5a8,
      transparent: true,
      opacity: 0.9,
    });

    const heights = [2.6, 3.6, 4.6];
    for (let i = 0; i < 3; i++) {
      const crystalGroup = new THREE.Group();
      const oct = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), coreMat);
      crystalGroup.add(oct);

      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.075, 8, 22), ringMat);
      ring.rotation.x = Math.PI / 3;
      crystalGroup.add(ring);

      const angle = (i / 3) * Math.PI * 2 + 0.5;
      crystalGroup.position.set(Math.cos(angle) * 14.5, heights[i], Math.sin(angle) * 14.5);
      this.group.add(crystalGroup);

      this.bossAttackOrbs.push({
        group: crystalGroup,
        angle,
        baseY: heights[i],
        respawnTimer: 0,
      });
    }
  }

  public getBossHp(): { hp: number; maxHp: number; defeated: boolean } {
    return { hp: this.hp, maxHp: this.maxHp, defeated: this.isDefeated };
  }

  public damageBoss(
    amount: number
  ): { dealt: number; defeated: boolean; hp: number; maxHp: number } {
    if (this.isDefeated || amount <= 0) {
      return { dealt: 0, defeated: this.isDefeated, hp: this.hp, maxHp: this.maxHp };
    }
    const prev = this.hp;
    this.hp = Math.max(0, this.hp - amount);
    const dealt = prev - this.hp;
    this.hitFlashTimer = 0.32;

    if (this.hp <= 0 && !this.isDefeated) {
      this.isDefeated = true;
      for (const orb of this.bossOrbs) {
        this.group.remove(orb.mesh);
      }
      this.bossOrbs = [];
      for (const crystal of this.bossAttackOrbs) {
        crystal.group.visible = false;
      }
    }

    return { dealt, defeated: this.isDefeated, hp: this.hp, maxHp: this.maxHp };
  }

  public checkAttackCrystalPickup(worldX: number, worldY: number, worldZ: number): boolean {
    if (this.isDefeated || this.isOpened) return false;
    const wp = new THREE.Vector3();
    for (const crystal of this.bossAttackOrbs) {
      if (crystal.respawnTimer > 0 || !crystal.group.visible) continue;
      crystal.group.getWorldPosition(wp);
      if (Math.hypot(worldX - wp.x, worldY - wp.y, worldZ - wp.z) < 2.1) {
        crystal.respawnTimer = 5.5;
        crystal.group.visible = false;

        // Spawn brief golden strike beam from the crystal straight to Mama Tarantula
        const startLocal = crystal.group.position.clone();
        const endLocal = this.mamaPivot.position.clone().add(new THREE.Vector3(0, 2.2, 0));
        const dir = endLocal.clone().sub(startLocal);
        const len = Math.max(0.5, dir.length());
        const beam = new THREE.Mesh(
          new THREE.CylinderGeometry(0.18, 0.34, len, 8),
          new THREE.MeshBasicMaterial({
            color: 0xffe46b,
            transparent: true,
            opacity: 0.92,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        );
        beam.position.copy(startLocal).addScaledVector(dir, 0.5);
        beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
        this.group.add(beam);
        this.strikeBeams.push({ mesh: beam, life: 0.42 });
        return true;
      }
    }
    return false;
  }

  public getBossHazards(): Array<{ x: number; y: number; z: number; radius: number }> {
    if (this.isOpened || this.isDefeated) return [];
    const out: Array<{ x: number; y: number; z: number; radius: number }> = [];
    const wp = new THREE.Vector3();
    for (const orb of this.bossOrbs) {
      orb.mesh.getWorldPosition(wp);
      out.push({ x: wp.x, y: wp.y, z: wp.z, radius: 0.95 });
    }
    return out;
  }

  public insertKey(): void {
    this.keyInsertedObj.visible = true;
    const mat = this.keySocketMesh.material;
    if (mat instanceof THREE.MeshStandardMaterial) {
      mat.emissive.setHex(0xffd54f);
      mat.emissiveIntensity = 1.6;
    }
  }

  public insertMedallion(index: number): void {
    const idx = Math.max(0, Math.min(2, index));
    if (this.medallionInsertedObjs[idx]) {
      this.medallionInsertedObjs[idx].visible = true;
    }
    const sock = this.medallionSockets[idx];
    if (sock && sock.material instanceof THREE.MeshStandardMaterial) {
      sock.material.emissiveIntensity = 1.7;
    }
  }

  public openCage(): void {
    this.isOpened = true;
    this.isDefeated = true;
    this.hp = 0;
    this.victoryBeam.visible = true;
    for (const orb of this.bossOrbs) {
      this.group.remove(orb.mesh);
    }
    this.bossOrbs = [];
    for (const crystal of this.bossAttackOrbs) {
      crystal.group.visible = false;
    }
  }

  public getWallWorldPos(): { x: number; z: number } {
    const localRot = this.facingYaw + Math.PI;
    const lx = 0;
    const lz = 5.4;
    return {
      x: this.x + lx * Math.cos(localRot) + lz * Math.sin(localRot),
      z: this.z - lx * Math.sin(localRot) + lz * Math.cos(localRot),
    };
  }

  public getMamaWorldPos(): { x: number; y: number; z: number } {
    const v = new THREE.Vector3();
    this.mamaPivot.getWorldPosition(v);
    return { x: v.x, y: v.y, z: v.z };
  }

  public update(dt: number): void {
    this.elapsed += dt;

    const beaconMat = this.beaconMesh.material;
    if (beaconMat instanceof THREE.MeshBasicMaterial) {
      beaconMat.opacity = this.isOpened
        ? Math.max(0, beaconMat.opacity - dt * 0.25)
        : 0.18 + Math.sin(this.elapsed * 2.5) * 0.08;
    }

    // Aggressive Queen Boss patrol + radial Magma-Silk orb attacks!
    const peaceful = this.isOpened || this.isDefeated;
    const patrolRadius = peaceful ? 13.5 : 8.5;
    this.mamaAngle += dt * (peaceful ? 0.22 : this.hp <= 50 ? 1.22 : 0.95);
    const mx = Math.cos(this.mamaAngle) * patrolRadius;
    const mz = Math.sin(this.mamaAngle) * patrolRadius;
    this.mamaPivot.position.set(
      mx,
      peaceful ? 0.05 : Math.abs(Math.sin(this.elapsed * 7.5)) * 0.18,
      mz
    );
    this.mamaPivot.rotation.y = -this.mamaAngle;

    if (this.hitFlashTimer > 0) {
      this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
      this.mamaBody.rotation.z = Math.sin(this.elapsed * 65) * 0.16;
      const pulse = 1 + (this.hitFlashTimer / 0.32) * 0.1;
      this.mamaBody.scale.setScalar(pulse);
    } else {
      this.mamaBody.rotation.z = THREE.MathUtils.lerp(this.mamaBody.rotation.z, 0, Math.min(1, dt * 12));
      this.mamaBody.scale.setScalar(1);
    }

    if (peaceful) {
      // Defeated Queen kneels & bows peacefully, ready to reconcile!
      this.mamaBody.rotation.x = THREE.MathUtils.lerp(this.mamaBody.rotation.x, 0.35, Math.min(1, dt * 3));
    } else {
      this.orbFireTimer -= dt;
      if (this.orbFireTimer <= 0) {
        this.orbFireTimer = this.hp <= 50 ? 1.55 : 2.2;
        this.spawnBossOrb();
      }
    }

    // Animate golden attack crystals around the Throne Room
    for (const crystal of this.bossAttackOrbs) {
      if (peaceful) {
        crystal.group.visible = false;
        continue;
      }
      if (crystal.respawnTimer > 0) {
        crystal.respawnTimer = Math.max(0, crystal.respawnTimer - dt);
        if (crystal.respawnTimer <= 0) crystal.group.visible = true;
      } else {
        crystal.angle += dt * 0.42;
        crystal.group.position.set(
          Math.cos(crystal.angle) * 14.5,
          crystal.baseY + Math.sin(this.elapsed * 2.8 + crystal.angle) * 0.45,
          Math.sin(crystal.angle) * 14.5
        );
        crystal.group.rotation.y += dt * 2.4;
      }
    }

    // Fade golden strike beams
    this.strikeBeams = this.strikeBeams.filter((b) => {
      b.life -= dt;
      const mat = b.mesh.material;
      if (mat instanceof THREE.MeshBasicMaterial) {
        mat.opacity = Math.max(0, b.life / 0.42);
      }
      if (b.life <= 0) {
        this.group.remove(b.mesh);
        return false;
      }
      return true;
    });

    // Update active boss orbs
    this.bossOrbs = this.bossOrbs.filter((orb) => {
      orb.age += dt;
      orb.mesh.position.x += orb.vx * dt;
      orb.mesh.position.z += orb.vz * dt;
      orb.mesh.rotation.y += dt * 5;
      orb.mesh.rotation.x += dt * 3.5;
      if (orb.age >= 2.2) {
        this.group.remove(orb.mesh);
        return false;
      }
      return true;
    });

    for (const leg of this.mamaLegs) {
      const ph = (leg.index % 2 === 0 ? 0 : Math.PI) + (leg.side > 0 ? Math.PI : 0);
      leg.hip.rotation.y = leg.baseYaw + Math.sin(this.elapsed * 9.5 + ph) * 0.28;
    }

    if (this.isOpened) {
      this.openProgress = Math.min(1, this.openProgress + dt * 0.9);
      this.doorPivot.rotation.y = -this.openProgress * (Math.PI * 0.78);
    }

    for (const fly of this.trappedFlies) {
      const flap = Math.sin(this.elapsed * 42 + fly.phase) * 0.65;
      fly.leftWing.rotation.y = flap;
      fly.rightWing.rotation.y = -flap;

      if (this.isOpened) {
        fly.group.position.y += dt * (2.6 + (fly.phase % 1.4));
        fly.group.position.x = fly.freeOffset.x + Math.sin(this.elapsed * 2.2 + fly.phase) * 2.6;
        fly.group.position.z = fly.freeOffset.z + Math.cos(this.elapsed * 2.2 + fly.phase) * 2.6;
        fly.group.rotation.y += dt * 3.0;
      } else {
        const a = fly.baseAngle + this.elapsed * 0.95;
        fly.group.position.set(
          Math.cos(a) * 1.45,
          fly.baseY + Math.sin(this.elapsed * 3.2 + fly.phase) * 0.28,
          Math.sin(a) * 1.45
        );
        fly.group.rotation.y = -a;
      }
    }
  }
}
