import * as THREE from 'three';
import type { ChaserSpeciesId, HatId } from '../shop';
import { createHatMesh } from './hats';

interface SpiderLeg {
  hip: THREE.Group;
  knee: THREE.Group;
  side: number;
  index: number;
  baseYaw: number;
}

export class BabyTarantula {
  public readonly group = new THREE.Group();
  private bodyRoot = new THREE.Group();
  private speciesRoot = new THREE.Group();
  private hatGroup = new THREE.Group();

  private legs: SpiderLeg[] = [];
  private pedipalps: THREE.Group[] = [];
  private simpleLegs: THREE.Group[] = [];
  private wings: THREE.Group[] = [];
  private tailPivot: THREE.Group | null = null;

  private elapsed = 0;
  private currentSpecies: ChaserSpeciesId = 'tarantula';
  private currentHat: HatId = 'velvet_tophat';
  private hatBaseY = 1.66;
  private hatBaseZ = -0.26;

  constructor() {
    this.group.add(this.bodyRoot);
    this.bodyRoot.add(this.speciesRoot);
    this.bodyRoot.add(this.hatGroup);
    this.rebuildSpecies();
    this.rebuildHat();
  }

  public setSpecies(species: ChaserSpeciesId): void {
    if (this.currentSpecies === species) return;
    this.currentSpecies = species;
    this.rebuildSpecies();
    this.rebuildHat();
  }

  public setHat(hat: HatId): void {
    if (this.currentHat === hat) return;
    this.currentHat = hat;
    this.rebuildHat();
  }

  private clearGroup(g: THREE.Group): void {
    while (g.children.length > 0) {
      g.remove(g.children[0]);
    }
  }

  private rebuildHat(): void {
    this.clearGroup(this.hatGroup);
    if (this.currentHat === 'none') return;

    const hat = createHatMesh(this.currentHat);
    this.hatGroup.add(hat);
    this.hatGroup.position.set(0.05, this.hatBaseY, this.hatBaseZ);
    this.hatGroup.rotation.set(0.08, 0, -0.15);
  }

  private rebuildSpecies(): void {
    this.clearGroup(this.speciesRoot);
    this.legs = [];
    this.pedipalps = [];
    this.simpleLegs = [];
    this.wings = [];
    this.tailPivot = null;

    switch (this.currentSpecies) {
      case 'frog':
        this.buildFrog();
        break;
      case 'fox':
        this.buildFox();
        break;
      case 'owl':
        this.buildOwl();
        break;
      default:
        this.buildTarantula();
        break;
    }
  }

  private buildTarantula(): void {
    this.hatBaseY = 1.66;
    this.hatBaseZ = -0.26;

    const furDarkMat = new THREE.MeshStandardMaterial({ color: 0x4d2e24, roughness: 0.92, metalness: 0.02 });
    const furWarmMat = new THREE.MeshStandardMaterial({ color: 0x855036, roughness: 0.88, metalness: 0.02 });
    const furStripeMat = new THREE.MeshStandardMaterial({ color: 0xf0a65c, roughness: 0.84 });
    const pawMat = new THREE.MeshStandardMaterial({ color: 0xf0b882, roughness: 0.82 });
    const eyeGlossMat = new THREE.MeshStandardMaterial({ color: 0x09080c, roughness: 0.04, metalness: 0.35 });
    const catchlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const blushMat = new THREE.MeshStandardMaterial({
      color: 0xe87b88,
      emissive: 0x722330,
      emissiveIntensity: 0.35,
      roughness: 0.8,
    });

    const abdomen = new THREE.Mesh(new THREE.SphereGeometry(0.95, 18, 14), furDarkMat);
    abdomen.scale.set(1.08, 0.94, 1.15);
    abdomen.position.set(0, 1.02, 0.88);
    abdomen.castShadow = true;
    this.speciesRoot.add(abdomen);

    for (let i = 0; i < 3; i++) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.86 - i * 0.12, 0.11, 10, 20), furStripeMat);
      band.position.set(0, 1.04 + (i === 1 ? 0.03 : -0.02), 0.56 + i * 0.36);
      band.scale.set(1.06, 0.92, 0.65);
      this.speciesRoot.add(band);
    }

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.76, 18, 14), furWarmMat);
    head.scale.set(1.08, 0.92, 1.02);
    head.position.set(0, 0.98, -0.35);
    head.castShadow = true;
    this.speciesRoot.add(head);

    for (const side of [-1, 1]) {
      const cheekFur = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), furStripeMat);
      cheekFur.position.set(side * 0.56, 0.86, -0.62);
      this.speciesRoot.add(cheekFur);

      const blush = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), blushMat);
      blush.scale.set(1.2, 0.7, 0.5);
      blush.position.set(side * 0.48, 0.8, -0.94);
      this.speciesRoot.add(blush);

      const bigEye = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), eyeGlossMat);
      bigEye.position.set(side * 0.25, 1.06, -0.98);
      this.speciesRoot.add(bigEye);

      const shine1 = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), catchlightMat);
      shine1.position.set(side * 0.25 + side * 0.05, 1.15, -1.19);
      this.speciesRoot.add(shine1);

      const shine2 = new THREE.Mesh(new THREE.SphereGeometry(0.038, 6, 6), catchlightMat);
      shine2.position.set(side * 0.25 - side * 0.06, 0.99, -1.2);
      this.speciesRoot.add(shine2);

      const sideEye = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 10), eyeGlossMat);
      sideEye.position.set(side * 0.54, 1.06, -0.82);
      this.speciesRoot.add(sideEye);

      const palpPivot = new THREE.Group();
      palpPivot.position.set(side * 0.24, 0.72, -1.0);
      const seg = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.24, 6, 8), furWarmMat);
      seg.position.set(side * 0.04, -0.1, -0.14);
      seg.rotation.x = 0.75;
      palpPivot.add(seg);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), pawMat);
      tip.position.set(side * 0.06, -0.2, -0.28);
      palpPivot.add(tip);
      this.pedipalps.push(palpPivot);
      this.speciesRoot.add(palpPivot);
    }

    const upperLegGeo = new THREE.CapsuleGeometry(0.115, 0.65, 6, 8);
    const lowerLegGeo = new THREE.CapsuleGeometry(0.09, 0.78, 6, 8);
    const pawGeo = new THREE.SphereGeometry(0.125, 8, 8);
    const zOffsets = [-0.55, -0.22, 0.12, 0.45];
    const baseYaws = [0.68, 0.24, -0.2, -0.65];

    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const hip = new THREE.Group();
        hip.position.set(side * 0.62, 0.88, zOffsets[i]);
        hip.rotation.y = side * baseYaws[i];

        const upper = new THREE.Mesh(upperLegGeo, furDarkMat);
        upper.position.set(side * 0.42, 0.24, 0);
        upper.rotation.z = -side * 1.05;
        upper.castShadow = true;
        hip.add(upper);

        const kneeBand = new THREE.Mesh(new THREE.SphereGeometry(0.135, 8, 8), furStripeMat);
        kneeBand.position.set(side * 0.78, 0.44, 0);
        hip.add(kneeBand);

        const knee = new THREE.Group();
        knee.position.set(side * 0.78, 0.44, 0);
        const lower = new THREE.Mesh(lowerLegGeo, furWarmMat);
        lower.position.set(side * 0.26, -0.58, 0);
        lower.rotation.z = side * 0.36;
        lower.castShadow = true;
        knee.add(lower);

        const paw = new THREE.Mesh(pawGeo, pawMat);
        paw.position.set(side * 0.44, -1.04, 0);
        paw.scale.set(1.15, 0.75, 1.15);
        knee.add(paw);

        hip.add(knee);
        this.speciesRoot.add(hip);
        this.legs.push({ hip, knee, side, index: i, baseYaw: side * baseYaws[i] });
      }
    }
  }

  private buildFrog(): void {
    this.hatBaseY = 1.9;
    this.hatBaseZ = -0.15;

    const greenMat = new THREE.MeshStandardMaterial({ color: 0x4ad66d, roughness: 0.45, metalness: 0.05 });
    const bellyMat = new THREE.MeshStandardMaterial({ color: 0xfff3c4, roughness: 0.65 });
    const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const pupilMat = new THREE.MeshStandardMaterial({ color: 0x0b0a10, roughness: 0.05 });
    const blushMat = new THREE.MeshStandardMaterial({ color: 0xff8ea0, roughness: 0.75 });

    const body = new THREE.Mesh(new THREE.SphereGeometry(1.06, 18, 14), greenMat);
    body.scale.set(1.18, 0.88, 1.12);
    body.position.set(0, 1.0, 0.05);
    body.castShadow = true;
    this.speciesRoot.add(body);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.88, 14, 12), bellyMat);
    belly.scale.set(1.02, 0.72, 0.92);
    belly.position.set(0, 0.78, -0.34);
    this.speciesRoot.add(belly);

    // Big adorable top-mounted eyes
    for (const side of [-1, 1]) {
      const bump = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 12), greenMat);
      bump.position.set(side * 0.56, 1.72, -0.44);
      this.speciesRoot.add(bump);

      const white = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), eyeWhiteMat);
      white.position.set(side * 0.58, 1.75, -0.68);
      this.speciesRoot.add(white);

      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), pupilMat);
      pupil.position.set(side * 0.58, 1.76, -0.88);
      this.speciesRoot.add(pupil);

      const shine = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), eyeWhiteMat);
      shine.position.set(side * 0.62, 1.84, -1.01);
      this.speciesRoot.add(shine);

      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), blushMat);
      cheek.scale.set(1.2, 0.65, 0.5);
      cheek.position.set(side * 0.72, 1.04, -0.92);
      this.speciesRoot.add(cheek);
    }

    // 4 cute bouncy legs
    const legCoords: [number, number, boolean][] = [
      [-0.78, -0.42, true],
      [0.78, -0.42, true],
      [-0.96, 0.58, false],
      [0.96, 0.58, false],
    ];
    for (const [lx, lz, isFront] of legCoords) {
      const piv = new THREE.Group();
      piv.position.set(lx, isFront ? 0.58 : 0.72, lz);
      const limb = new THREE.Mesh(
        new THREE.CapsuleGeometry(isFront ? 0.16 : 0.24, isFront ? 0.45 : 0.62, 6, 8),
        greenMat
      );
      limb.position.y = -0.3;
      limb.castShadow = true;
      piv.add(limb);

      const foot = new THREE.Mesh(new THREE.SphereGeometry(isFront ? 0.2 : 0.28, 8, 8), bellyMat);
      foot.scale.set(1.2, 0.42, 1.35);
      foot.position.set(0, -0.58, -0.14);
      piv.add(foot);

      this.simpleLegs.push(piv);
      this.speciesRoot.add(piv);
    }
  }

  private buildFox(): void {
    this.hatBaseY = 2.08;
    this.hatBaseZ = -0.68;

    const orangeMat = new THREE.MeshStandardMaterial({ color: 0xf27d2e, roughness: 0.85 });
    const creamMat = new THREE.MeshStandardMaterial({ color: 0xfff5e0, roughness: 0.88 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x261a16, roughness: 0.65 });
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0b0a10, roughness: 0.04 });
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.68, 0.96, 10, 14), orangeMat);
    body.rotation.x = Math.PI / 2;
    body.position.set(0, 1.05, 0.2);
    body.castShadow = true;
    this.speciesRoot.add(body);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.56, 12, 10), creamMat);
    belly.scale.set(0.95, 0.85, 1.1);
    belly.position.set(0, 0.95, -0.36);
    this.speciesRoot.add(belly);

    // Cute big head
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.68, 16, 14), orangeMat);
    head.scale.set(1.12, 0.96, 1.02);
    head.position.set(0, 1.56, -0.68);
    head.castShadow = true;
    this.speciesRoot.add(head);

    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.56, 10), creamMat);
    snout.rotation.x = -Math.PI / 2;
    snout.position.set(0, 1.4, -1.32);
    this.speciesRoot.add(snout);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), darkMat);
    nose.position.set(0, 1.42, -1.58);
    this.speciesRoot.add(nose);

    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.62, 6), orangeMat);
      ear.position.set(side * 0.44, 2.22, -0.58);
      ear.rotation.z = -side * 0.22;
      this.speciesRoot.add(ear);

      const innerEar = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.4, 5), creamMat);
      innerEar.position.set(side * 0.44, 2.18, -0.66);
      innerEar.rotation.z = -side * 0.22;
      this.speciesRoot.add(innerEar);

      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), eyeMat);
      eye.position.set(side * 0.3, 1.66, -1.24);
      this.speciesRoot.add(eye);

      const shine = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), whiteMat);
      shine.position.set(side * 0.33, 1.72, -1.36);
      this.speciesRoot.add(shine);
    }

    // Fluffy wagging tail with white tip!
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 1.12, 1.0);
    const tailBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.85, 8, 12), orangeMat);
    tailBody.rotation.x = Math.PI / 3;
    tailBody.position.set(0, 0.3, 0.48);
    tailPivot.add(tailBody);

    const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), creamMat);
    tailTip.position.set(0, 0.64, 0.92);
    tailPivot.add(tailTip);

    this.tailPivot = tailPivot;
    this.speciesRoot.add(tailPivot);

    // 4 trotting paws
    const pawCoords: [number, number][] = [
      [-0.4, -0.35],
      [0.4, -0.35],
      [-0.44, 0.66],
      [0.44, 0.66],
    ];
    for (const [px, pz] of pawCoords) {
      const piv = new THREE.Group();
      piv.position.set(px, 0.72, pz);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.65, 8), darkMat);
      leg.position.y = -0.32;
      leg.castShadow = true;
      piv.add(leg);
      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), creamMat);
      paw.position.set(0, -0.66, -0.04);
      piv.add(paw);
      this.simpleLegs.push(piv);
      this.speciesRoot.add(piv);
    }
  }

  private buildOwl(): void {
    this.hatBaseY = 2.08;
    this.hatBaseZ = -0.1;

    const brownMat = new THREE.MeshStandardMaterial({ color: 0x8f6642, roughness: 0.88 });
    const creamMat = new THREE.MeshStandardMaterial({ color: 0xfff0d4, roughness: 0.85 });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xffd147,
      emissive: 0x8c5c00,
      emissiveIntensity: 0.4,
      roughness: 0.2,
    });
    const beakMat = new THREE.MeshStandardMaterial({ color: 0xff9f2e, roughness: 0.4 });
    const pupilMat = new THREE.MeshStandardMaterial({ color: 0x0b0a10, roughness: 0.05 });
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    // Round fluffy owl body
    const body = new THREE.Mesh(new THREE.SphereGeometry(1.08, 18, 14), brownMat);
    body.scale.set(1.04, 1.12, 0.96);
    body.position.set(0, 1.16, 0);
    body.castShadow = true;
    this.speciesRoot.add(body);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.84, 14, 12), creamMat);
    belly.scale.set(0.95, 1.0, 0.65);
    belly.position.set(0, 1.05, -0.58);
    this.speciesRoot.add(belly);

    // Cute beak
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.34, 6), beakMat);
    beak.rotation.x = -Math.PI / 2;
    beak.position.set(0, 1.48, -1.04);
    this.speciesRoot.add(beak);

    for (const side of [-1, 1]) {
      // Ear tufts
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.52, 6), brownMat);
      tuft.position.set(side * 0.58, 2.02, -0.18);
      tuft.rotation.z = -side * 0.38;
      this.speciesRoot.add(tuft);

      // Huge sparkling golden-rimmed owl eyes!
      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), goldMat);
      iris.position.set(side * 0.38, 1.62, -0.82);
      this.speciesRoot.add(iris);

      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 10), pupilMat);
      pupil.position.set(side * 0.38, 1.62, -1.06);
      this.speciesRoot.add(pupil);

      const shine = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), whiteMat);
      shine.position.set(side * 0.43, 1.71, -1.24);
      this.speciesRoot.add(shine);

      // Flapping feathery wings
      const wingPivot = new THREE.Group();
      wingPivot.position.set(side * 0.96, 1.42, 0);
      const wing = new THREE.Mesh(new THREE.SphereGeometry(0.68, 10, 8), brownMat);
      wing.scale.set(0.32, 0.92, 0.72);
      wing.position.set(side * 0.18, -0.25, 0.08);
      wing.castShadow = true;
      wingPivot.add(wing);
      this.wings.push(wingPivot);
      this.speciesRoot.add(wingPivot);

      // Cute little feet
      const footPivot = new THREE.Group();
      footPivot.position.set(side * 0.38, 0.24, -0.15);
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), beakMat);
      foot.scale.set(1.15, 0.48, 1.35);
      footPivot.add(foot);
      this.simpleLegs.push(footPivot);
      this.speciesRoot.add(footPivot);
    }
  }

  public getCurrentPos(): { x: number; y: number; z: number } {
    return {
      x: this.group.position.x,
      y: this.group.position.y,
      z: this.group.position.z,
    };
  }

  public update(
    dt: number,
    speed: number,
    targetX: number,
    targetY: number,
    targetZ: number,
    targetYaw: number,
    excited: boolean
  ): void {
    this.elapsed += dt;

    this.group.position.x = THREE.MathUtils.lerp(this.group.position.x, targetX, Math.min(1, dt * 10));
    this.group.position.y = THREE.MathUtils.lerp(this.group.position.y, targetY, Math.min(1, dt * 10));
    this.group.position.z = THREE.MathUtils.lerp(this.group.position.z, targetZ, Math.min(1, dt * 10));

    const diff = Math.atan2(
      Math.sin(targetYaw - this.group.rotation.y),
      Math.cos(targetYaw - this.group.rotation.y)
    );
    this.group.rotation.y += diff * Math.min(1, dt * 8.5);

    const gaitSpeed = Math.max(7, speed * 0.55) * (excited ? 1.3 : 1.0);
    const bounceAmp = this.currentSpecies === 'frog' ? 0.34 : 0.18;
    const bounce = Math.abs(Math.sin(this.elapsed * gaitSpeed)) * bounceAmp;
    this.bodyRoot.position.y = bounce;

    const isClimbing = targetY > this.group.position.y + 0.15;
    this.bodyRoot.rotation.z = Math.sin(this.elapsed * gaitSpeed * 0.5) * 0.08;
    this.bodyRoot.rotation.x = isClimbing ? 0.24 : excited ? -0.14 : -0.04;

    this.hatGroup.position.y = this.hatBaseY + Math.sin(this.elapsed * gaitSpeed - 0.6) * 0.06;
    this.hatGroup.rotation.z = -0.15 + Math.sin(this.elapsed * gaitSpeed * 0.5 - 0.5) * 0.08;

    for (const leg of this.legs) {
      const phaseOffset = (leg.index % 2 === 0 ? 0 : Math.PI) + (leg.side > 0 ? Math.PI : 0);
      const cycle = this.elapsed * gaitSpeed + phaseOffset;
      const swing = Math.sin(cycle) * 0.34;
      const lift = Math.max(0, Math.cos(cycle)) * 0.38;
      leg.hip.rotation.y = leg.baseYaw + swing;
      leg.hip.rotation.z = leg.side * lift;
      leg.knee.rotation.z = -leg.side * lift * 0.65;
    }

    for (let i = 0; i < this.pedipalps.length; i++) {
      this.pedipalps[i].rotation.x = Math.sin(this.elapsed * 9 + i * Math.PI) * 0.25;
    }

    for (let i = 0; i < this.simpleLegs.length; i++) {
      const phase = this.currentSpecies === 'frog' ? (i < 2 ? 0 : Math.PI) : i * (Math.PI / 2);
      this.simpleLegs[i].rotation.x = Math.sin(this.elapsed * gaitSpeed + phase) * 0.42;
    }

    for (let i = 0; i < this.wings.length; i++) {
      const side = i === 0 ? -1 : 1;
      this.wings[i].rotation.z = side * (0.28 + Math.sin(this.elapsed * (gaitSpeed * 1.1)) * 0.42);
    }

    if (this.tailPivot) {
      this.tailPivot.rotation.y = Math.sin(this.elapsed * 8.5) * 0.35;
    }
  }
}
