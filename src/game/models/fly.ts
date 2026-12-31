import * as THREE from 'three';
import type { HatId, PlayerSpeciesId } from '../shop';
import { createHatMesh } from './hats';

interface WingEntry {
  mesh: THREE.Mesh;
  side: number; // -1 left, +1 right
  baseRotZ: number;
  phaseOffset: number;
}

export class FlyCharacter {
  public readonly group = new THREE.Group();
  private bodyGroup = new THREE.Group();
  private speciesRoot = new THREE.Group();
  private hatMount = new THREE.Group();
  private wings: WingEntry[] = [];
  private legs: THREE.Group[] = [];
  private shieldMesh!: THREE.Mesh;
  private magnetRing!: THREE.Mesh;
  private speedAura!: THREE.Group;
  private immortalityAura!: THREE.Group;
  private trappedSilk!: THREE.Group;
  private flyLight!: THREE.PointLight;
  private elapsed = 0;

  private currentSpecies: PlayerSpeciesId = 'fly';
  private currentHat: HatId = 'none';

  constructor() {
    this.group.add(this.bodyGroup);
    this.bodyGroup.add(this.speciesRoot);
    this.bodyGroup.add(this.hatMount);

    this.buildAurasAndLight();
    this.rebuildSpecies();
    this.rebuildHat();
  }

  public setSpecies(species: PlayerSpeciesId): void {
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
    this.clearGroup(this.hatMount);
    if (this.currentHat === 'none') return;

    const hat = createHatMesh(this.currentHat);
    hat.scale.setScalar(0.34);

    // Per-species head crown anchor so every hat sits jauntily & adorably!
    const anchors: Record<PlayerSpeciesId, [number, number, number]> = {
      fly: [0, 0.27, -0.42],
      bee: [0, 0.34, -0.34],
      ladybug: [0, 0.28, -0.34],
      butterfly: [0, 0.26, -0.36],
      dragonfly: [0, 0.24, -0.42],
    };
    const [hx, hy, hz] = anchors[this.currentSpecies];
    this.hatMount.position.set(hx, hy, hz);
    this.hatMount.rotation.set(0.08, 0, -0.14);
    this.hatMount.add(hat);
  }

  private createOvalWingShape(length = 1.12, width = 0.34): THREE.Shape {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.bezierCurveTo(length * 0.26, width * 0.56, length * 0.78, width, length, width * 0.22);
    s.bezierCurveTo(length * 1.08, -width * 0.3, length * 0.76, -width * 1.0, length * 0.32, -width * 0.65);
    s.bezierCurveTo(length * 0.14, -width * 0.45, 0.04, -0.05, 0, 0);
    return s;
  }

  private addWingPair(
    shape: THREE.Shape,
    mat: THREE.Material,
    xOffset: number,
    yOffset: number,
    zOffset: number,
    spreadZ: number,
    phaseOffset = 0,
    scale = 1.0
  ): void {
    const geo = new THREE.ShapeGeometry(shape, 12);

    const left = new THREE.Mesh(geo, mat);
    left.position.set(-xOffset, yOffset, zOffset);
    left.rotation.x = -Math.PI / 2;
    left.rotation.z = Math.PI - spreadZ;
    left.scale.setScalar(scale);
    this.speciesRoot.add(left);
    this.wings.push({ mesh: left, side: -1, baseRotZ: Math.PI - spreadZ, phaseOffset });

    const right = new THREE.Mesh(geo, mat);
    right.position.set(xOffset, yOffset, zOffset);
    right.rotation.x = -Math.PI / 2;
    right.rotation.z = spreadZ;
    right.scale.setScalar(scale);
    this.speciesRoot.add(right);
    this.wings.push({ mesh: right, side: 1, baseRotZ: spreadZ, phaseOffset });
  }

  private addLegs(color: number, zPositions: number[], yPos = -0.16, pollenBaskets = false): void {
    const limbMat = new THREE.MeshStandardMaterial({ color, roughness: 0.65 });
    const legGeo = new THREE.CylinderGeometry(0.018, 0.013, 0.34, 5);
    const pollenMat = new THREE.MeshStandardMaterial({
      color: 0xffd53b,
      emissive: 0xa67400,
      emissiveIntensity: 0.35,
      roughness: 0.72,
    });

    for (const side of [-1, 1]) {
      for (let i = 0; i < zPositions.length; i++) {
        const legPivot = new THREE.Group();
        legPivot.position.set(side * 0.22, yPos, zPositions[i]);
        const leg = new THREE.Mesh(legGeo, limbMat);
        leg.position.set(side * 0.06, -0.14, 0.04);
        leg.rotation.z = side * 0.42;
        leg.rotation.x = 0.35;
        legPivot.add(leg);

        // Cute golden pollen baskets (corbiculae) on bee hind legs!
        if (pollenBaskets && i === zPositions.length - 1) {
          const basket = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), pollenMat);
          basket.position.set(side * 0.1, -0.22, 0.07);
          basket.scale.set(1.1, 0.9, 1.15);
          legPivot.add(basket);
        }

        this.legs.push(legPivot);
        this.speciesRoot.add(legPivot);
      }
    }
  }

  private rebuildSpecies(): void {
    this.clearGroup(this.speciesRoot);
    this.wings = [];
    this.legs = [];

    switch (this.currentSpecies) {
      case 'bee':
        this.buildBee();
        break;
      case 'ladybug':
        this.buildLadybug();
        break;
      case 'butterfly':
        this.buildButterfly();
        break;
      case 'dragonfly':
        this.buildDragonfly();
        break;
      default:
        this.buildFly();
        break;
    }
  }

  private buildFly(): void {
    const thoraxMat = new THREE.MeshStandardMaterial({
      color: 0x22786e,
      emissive: 0x0e3d38,
      emissiveIntensity: 0.38,
      metalness: 0.72,
      roughness: 0.22,
    });
    const abdomenMat = new THREE.MeshStandardMaterial({
      color: 0x26947e,
      emissive: 0x104a3f,
      emissiveIntensity: 0.35,
      metalness: 0.78,
      roughness: 0.18,
    });
    const stripeMat = new THREE.MeshStandardMaterial({
      color: 0x0d191a,
      metalness: 0.5,
      roughness: 0.35,
    });
    const eyeMat = new THREE.MeshStandardMaterial({
      color: 0xc92a38,
      emissive: 0x62111a,
      emissiveIntensity: 0.55,
      metalness: 0.25,
      roughness: 0.14,
    });
    const limbMat = new THREE.MeshStandardMaterial({ color: 0x111718, roughness: 0.6 });

    const thorax = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), thoraxMat);
    thorax.scale.set(0.95, 0.88, 1.18);
    thorax.castShadow = true;
    this.speciesRoot.add(thorax);

    const abdomen = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 12), abdomenMat);
    abdomen.scale.set(0.92, 0.82, 1.38);
    abdomen.position.set(0, -0.04, 0.56);
    abdomen.castShadow = true;
    this.speciesRoot.add(abdomen);

    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.29 - i * 0.035, 0.032, 8, 16), stripeMat);
      ring.position.set(0, -0.04, 0.38 + i * 0.18);
      ring.scale.set(1.0, 0.88, 1.0);
      this.speciesRoot.add(ring);
    }

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), thoraxMat);
    head.position.set(0, 0.05, -0.44);
    head.scale.set(1.08, 0.95, 0.92);
    this.speciesRoot.add(head);

    const eyeGeo = new THREE.SphereGeometry(0.155, 12, 10);
    const gleamMat = new THREE.MeshBasicMaterial({ color: 0xffd7dc });
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(eyeGeo, eyeMat);
      eye.position.set(side * 0.17, 0.09, -0.48);
      eye.scale.set(0.85, 1.1, 1.05);
      this.speciesRoot.add(eye);

      const gleam = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 6), gleamMat);
      gleam.position.set(side * 0.22, 0.16, -0.56);
      this.speciesRoot.add(gleam);

      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.02, 0.24, 6), limbMat);
      ant.position.set(side * 0.09, 0.22, -0.62);
      ant.rotation.x = -0.7;
      ant.rotation.z = -side * 0.35;
      this.speciesRoot.add(ant);
    }

    const wingMat = new THREE.MeshPhysicalMaterial({
      color: 0xd8fff7,
      emissive: 0x4fd4c2,
      emissiveIntensity: 0.48,
      transparent: true,
      opacity: 0.56,
      roughness: 0.1,
      metalness: 0.15,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.addWingPair(this.createOvalWingShape(1.12, 0.34), wingMat, 0.14, 0.22, -0.02, 0.32);
    this.addLegs(0x111718, [-0.18, 0.01, 0.2]);
  }

  private buildBee(): void {
    // Extra-polished plump fuzzy Golden Bee ("Abeille Dorée")!
    const honeyMat = new THREE.MeshStandardMaterial({
      color: 0xffc830,
      emissive: 0x704900,
      emissiveIntensity: 0.25,
      roughness: 0.62,
      metalness: 0.08,
    });
    const fuzzCollarMat = new THREE.MeshStandardMaterial({
      color: 0xffe47a,
      emissive: 0x5c4200,
      emissiveIntensity: 0.18,
      roughness: 0.9,
    });
    const stripeMat = new THREE.MeshStandardMaterial({
      color: 0x1b1510,
      roughness: 0.72,
      metalness: 0.08,
    });
    const eyeMat = new THREE.MeshStandardMaterial({
      color: 0x0d0a10,
      roughness: 0.05,
      metalness: 0.35,
    });
    const blushMat = new THREE.MeshStandardMaterial({
      color: 0xff8ea0,
      emissive: 0x802a3c,
      emissiveIntensity: 0.32,
      roughness: 0.75,
    });
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    // Plump fuzzy golden thorax
    const thorax = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 14), honeyMat);
    thorax.scale.set(1.06, 0.98, 1.12);
    thorax.castShadow = true;
    this.speciesRoot.add(thorax);

    // Cute fluffy mane / collar puffs around neck
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), fuzzCollarMat);
      puff.position.set(Math.cos(a) * 0.28, Math.sin(a) * 0.24, -0.2);
      this.speciesRoot.add(puff);
    }

    // Round adorable striped abdomen
    const abdomen = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 14), honeyMat);
    abdomen.scale.set(1.02, 0.94, 1.32);
    abdomen.position.set(0, -0.02, 0.56);
    abdomen.castShadow = true;
    this.speciesRoot.add(abdomen);

    // Crisp velvet-black bee stripes
    const stripeConfigs: [number, number][] = [
      [0.37, 0.32],
      [0.41, 0.55],
      [0.35, 0.79],
      [0.24, 0.98],
    ];
    for (const [r, z] of stripeConfigs) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(r, 0.068, 10, 22), stripeMat);
      band.position.set(0, -0.02, z);
      band.scale.set(1.04, 0.94, 0.95);
      this.speciesRoot.add(band);
    }

    // Tiny cute dark stinger at the tail tip
    const stinger = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.24, 8), stripeMat);
    stinger.rotation.x = Math.PI / 2;
    stinger.position.set(0, -0.02, 1.18);
    this.speciesRoot.add(stinger);

    // Cute round fuzzy head
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), honeyMat);
    head.position.set(0, 0.06, -0.38);
    head.castShadow = true;
    this.speciesRoot.add(head);

    // Big glossy kawaii dark eyes + dual white catchlights + rosy cheeks + antennae
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.125, 12, 10), eyeMat);
      eye.position.set(side * 0.16, 0.11, -0.58);
      this.speciesRoot.add(eye);

      const shine1 = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), whiteMat);
      shine1.position.set(side * 0.19, 0.16, -0.68);
      this.speciesRoot.add(shine1);

      const shine2 = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), whiteMat);
      shine2.position.set(side * 0.13, 0.08, -0.69);
      this.speciesRoot.add(shine2);

      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), blushMat);
      cheek.scale.set(1.25, 0.72, 0.5);
      cheek.position.set(side * 0.21, 0.0, -0.55);
      this.speciesRoot.add(cheek);

      const antStem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.02, 0.24, 6), stripeMat);
      antStem.position.set(side * 0.11, 0.3, -0.49);
      antStem.rotation.x = -0.65;
      antStem.rotation.z = -side * 0.35;
      this.speciesRoot.add(antStem);

      const antTip = new THREE.Mesh(new THREE.SphereGeometry(0.036, 7, 7), stripeMat);
      antTip.position.set(side * 0.16, 0.39, -0.58);
      this.speciesRoot.add(antTip);
    }

    // Honey-sheen translucent buzzing wings (upper larger + lower smaller pair!)
    const wingMat = new THREE.MeshPhysicalMaterial({
      color: 0xfff8d8,
      emissive: 0xffc84a,
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.62,
      roughness: 0.08,
      metalness: 0.1,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.addWingPair(this.createOvalWingShape(1.18, 0.42), wingMat, 0.18, 0.28, -0.02, 0.28, 0, 1.0);
    this.addWingPair(this.createOvalWingShape(0.84, 0.3), wingMat, 0.16, 0.22, 0.14, 0.52, 0.35, 0.92);

    // Little tucked dark legs with bright golden pollen baskets on the hind legs!
    this.addLegs(0x1b1510, [-0.14, 0.06, 0.26], -0.2, true);
  }

  private buildLadybug(): void {
    const shellMat = new THREE.MeshStandardMaterial({
      color: 0xe62939,
      emissive: 0x5c0710,
      emissiveIntensity: 0.25,
      metalness: 0.22,
      roughness: 0.14,
    });
    const blackMat = new THREE.MeshStandardMaterial({
      color: 0x16161c,
      roughness: 0.35,
      metalness: 0.2,
    });
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    // Glossy dome shell
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.46, 16, 14), shellMat);
    body.scale.set(1.06, 0.78, 1.24);
    body.position.set(0, 0.02, 0.16);
    body.castShadow = true;
    this.speciesRoot.add(body);

    // Split seam along center back
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.08, 1.08), blackMat);
    seam.position.set(0, 0.34, 0.18);
    this.speciesRoot.add(seam);

    // Black polka dots
    const dotGeo = new THREE.SphereGeometry(0.105, 8, 8);
    const dotCoords: [number, number, number][] = [
      [-0.24, 0.26, -0.05],
      [0.24, 0.26, -0.05],
      [-0.3, 0.2, 0.24],
      [0.3, 0.2, 0.24],
      [-0.18, 0.25, 0.48],
      [0.18, 0.25, 0.48],
    ];
    for (const [dx, dy, dz] of dotCoords) {
      const dot = new THREE.Mesh(dotGeo, blackMat);
      dot.scale.set(1.0, 0.48, 1.0);
      dot.position.set(dx, dy, dz);
      this.speciesRoot.add(dot);
    }

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), blackMat);
    head.position.set(0, 0.02, -0.36);
    this.speciesRoot.add(head);

    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), whiteMat);
      eye.position.set(side * 0.13, 0.08, -0.53);
      this.speciesRoot.add(eye);

      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.042, 6, 6), blackMat);
      pupil.position.set(side * 0.14, 0.08, -0.58);
      this.speciesRoot.add(pupil);
    }

    const underWingMat = new THREE.MeshPhysicalMaterial({
      color: 0xe8e4e0,
      transparent: true,
      opacity: 0.48,
      roughness: 0.15,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.addWingPair(this.createOvalWingShape(1.05, 0.34), underWingMat, 0.2, 0.16, 0.06, 0.35);
    this.addLegs(0x16161c, [-0.14, 0.06, 0.28], -0.2);
  }

  private buildButterfly(): void {
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x1d2436,
      roughness: 0.55,
      metalness: 0.25,
    });
    const wingMat = new THREE.MeshPhysicalMaterial({
      color: 0x2ec4ff,
      emissive: 0x1167c9,
      emissiveIntensity: 0.55,
      transparent: true,
      opacity: 0.88,
      metalness: 0.42,
      roughness: 0.14,
      side: THREE.DoubleSide,
    });
    const lowerWingMat = new THREE.MeshPhysicalMaterial({
      color: 0x4592ff,
      emissive: 0x1540a8,
      emissiveIntensity: 0.48,
      transparent: true,
      opacity: 0.84,
      metalness: 0.38,
      roughness: 0.16,
      side: THREE.DoubleSide,
    });

    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.78, 8, 10), bodyMat);
    torso.rotation.x = Math.PI / 2;
    torso.position.set(0, 0, 0.16);
    torso.castShadow = true;
    this.speciesRoot.add(torso);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), bodyMat);
    head.position.set(0, 0.05, -0.36);
    this.speciesRoot.add(head);

    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xaef6ff });
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), eyeMat);
      eye.position.set(side * 0.11, 0.09, -0.47);
      this.speciesRoot.add(eye);

      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.014, 0.32, 6), bodyMat);
      ant.position.set(side * 0.09, 0.24, -0.5);
      ant.rotation.x = -0.65;
      ant.rotation.z = -side * 0.35;
      this.speciesRoot.add(ant);
    }

    // 4 large shimmering electric-blue Morpho wings
    const upperShape = this.createOvalWingShape(1.52, 0.68);
    const lowerShape = this.createOvalWingShape(1.16, 0.56);
    this.addWingPair(upperShape, wingMat, 0.1, 0.08, -0.1, 0.18, 0, 1.0);
    this.addWingPair(lowerShape, lowerWingMat, 0.1, 0.04, 0.28, 0.56, 0.15, 0.96);
    this.addLegs(0x1d2436, [-0.08, 0.12], -0.14);
  }

  private buildDragonfly(): void {
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: 0x084a7a,
      emissiveIntensity: 0.42,
      metalness: 0.84,
      roughness: 0.16,
    });
    const tailRingMat = new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      emissive: 0x0c7499,
      emissiveIntensity: 0.45,
      metalness: 0.72,
      roughness: 0.2,
    });
    const eyeMat = new THREE.MeshStandardMaterial({
      color: 0x4df5e8,
      emissive: 0x16807c,
      emissiveIntensity: 0.6,
      metalness: 0.35,
      roughness: 0.1,
    });

    const thorax = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), bodyMat);
    thorax.scale.set(0.95, 0.95, 1.25);
    thorax.castShadow = true;
    this.speciesRoot.add(thorax);

    // Long slender metallic segmented tail
    for (let i = 0; i < 6; i++) {
      const seg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11 - i * 0.011, 0.125 - i * 0.011, 0.24, 10),
        i % 2 === 0 ? bodyMat : tailRingMat
      );
      seg.rotation.x = Math.PI / 2;
      seg.position.set(0, 0.0, 0.38 + i * 0.22);
      this.speciesRoot.add(seg);
    }

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), bodyMat);
    head.position.set(0, 0.04, -0.42);
    this.speciesRoot.add(head);

    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), eyeMat);
      eye.position.set(side * 0.15, 0.08, -0.46);
      this.speciesRoot.add(eye);
    }

    const wingMat = new THREE.MeshPhysicalMaterial({
      color: 0xdcfaff,
      emissive: 0x3ef7ff,
      emissiveIntensity: 0.42,
      transparent: true,
      opacity: 0.56,
      roughness: 0.08,
      metalness: 0.18,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const slimWing = this.createOvalWingShape(1.62, 0.24);
    this.addWingPair(slimWing, wingMat, 0.12, 0.18, -0.08, 0.1, 0, 1.0);
    this.addWingPair(slimWing, wingMat, 0.12, 0.14, 0.16, 0.28, 0.5, 0.94);
    this.addLegs(0x0c3c54, [-0.12, 0.06, 0.2], -0.18);
  }

  private buildAurasAndLight(): void {
    // Firefly Shield glowing aura bubble
    this.shieldMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 18, 14),
      new THREE.MeshBasicMaterial({
        color: 0x6dffb3,
        transparent: true,
        opacity: 0.24,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.shieldMesh.visible = false;
    this.group.add(this.shieldMesh);

    // Magnet active halo ring
    this.magnetRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.85, 0.045, 8, 24),
      new THREE.MeshBasicMaterial({
        color: 0xba8bff,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
      })
    );
    this.magnetRing.rotation.x = Math.PI / 2;
    this.magnetRing.visible = false;
    this.group.add(this.magnetRing);

    // Speed boost cyan wind-aura & trailing rings
    this.speedAura = new THREE.Group();
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(0.75, 2.2, 12, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x3ef7ff,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    cone.rotation.x = -Math.PI / 2;
    cone.position.z = 0.7;
    this.speedAura.add(cone);

    for (let i = 0; i < 2; i++) {
      const trailRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.55 + i * 0.18, 0.035, 8, 20),
        new THREE.MeshBasicMaterial({
          color: 0x7efbff,
          transparent: true,
          opacity: 0.65 - i * 0.2,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      trailRing.position.z = 0.45 + i * 0.65;
      this.speedAura.add(trailRing);
    }
    this.speedAura.visible = false;
    this.group.add(this.speedAura);

    // Radiant golden 10-second Immortality Aura!
    this.immortalityAura = new THREE.Group();
    const goldenSphere = new THREE.Mesh(
      new THREE.SphereGeometry(1.12, 20, 16),
      new THREE.MeshBasicMaterial({
        color: 0xffe97a,
        transparent: true,
        opacity: 0.26,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.immortalityAura.add(goldenSphere);

    for (let i = 0; i < 2; i++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(1.15, 0.055, 8, 28),
        new THREE.MeshBasicMaterial({
          color: i === 0 ? 0xfff5a8 : 0xffbe2e,
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
        })
      );
      ring.rotation.x = i === 0 ? Math.PI / 3 : -Math.PI / 3;
      ring.rotation.y = i === 0 ? Math.PI / 4 : -Math.PI / 4;
      this.immortalityAura.add(ring);
    }
    this.immortalityAura.visible = false;
    this.group.add(this.immortalityAura);

    // Trapped spider silk cocoon rings
    this.trappedSilk = new THREE.Group();
    const silkMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.88,
    });
    const silkAngles: [number, number, number][] = [
      [0.4, 0.2, 0.1],
      [-0.5, 0.8, 0.6],
      [1.1, -0.4, 0.3],
    ];
    for (const [rx, ry, rz] of silkAngles) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.045, 7, 18), silkMat);
      band.rotation.set(rx, ry, rz);
      this.trappedSilk.add(band);
    }
    const strand = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.2, 6), silkMat);
    strand.rotation.z = Math.PI / 4;
    this.trappedSilk.add(strand);
    this.trappedSilk.visible = false;
    this.group.add(this.trappedSilk);

    this.flyLight = new THREE.PointLight(0x8ff5d4, 2.2, 9.5, 1.5);
    this.flyLight.position.set(0, 0.65, 0.3);
    this.group.add(this.flyLight);
  }

  public update(
    dt: number,
    options: {
      bankAngle: number;
      vy: number;
      isDiving: boolean;
      diveProgress: number;
      hasShield: boolean;
      hasMagnet: boolean;
      hasSpeedBoost: boolean;
      hasImmortality?: boolean;
      isTrapped?: boolean;
      stumbleFlash: boolean;
      invulnFlash: boolean;
    }
  ): void {
    this.elapsed += dt;
    const trapped = Boolean(options.isTrapped);
    const immortal = Boolean(options.hasImmortality);

    const isButterfly = this.currentSpecies === 'butterfly';
    const baseWingSpeed = isButterfly ? 18 : 58;
    const wingSpeed = trapped
      ? 88
      : immortal
      ? baseWingSpeed * 1.45
      : options.hasSpeedBoost
      ? baseWingSpeed * 1.35
      : options.isDiving
      ? baseWingSpeed * 0.55
      : baseWingSpeed;
    const flapAmp = isButterfly ? 0.85 : options.isDiving ? 0.28 : 0.62;

    for (const w of this.wings) {
      const flap = Math.sin(this.elapsed * wingSpeed + w.phaseOffset) * flapAmp;
      w.mesh.rotation.y = w.side === -1 ? flap : -flap;
    }

    const hoverBob = trapped
      ? Math.sin(this.elapsed * 42) * 0.08
      : Math.sin(this.elapsed * 9.5) * 0.065;
    this.bodyGroup.position.y = hoverBob;
    this.bodyGroup.position.x = trapped ? Math.sin(this.elapsed * 55) * 0.06 : 0;

    this.trappedSilk.visible = trapped;
    if (trapped) {
      this.trappedSilk.rotation.y += dt * 1.4;
    }

    const targetPitch = THREE.MathUtils.clamp(options.vy * 0.032, -0.42, 0.45);
    const diveSpin = options.isDiving ? options.diveProgress * Math.PI * 2 : 0;

    this.bodyGroup.rotation.z = THREE.MathUtils.lerp(
      this.bodyGroup.rotation.z,
      -options.bankAngle + diveSpin,
      Math.min(1, dt * 16)
    );
    this.bodyGroup.rotation.x = THREE.MathUtils.lerp(
      this.bodyGroup.rotation.x,
      options.isDiving ? -0.35 : targetPitch,
      Math.min(1, dt * 14)
    );

    const targetScaleY = options.isDiving ? 0.72 : 1.0;
    this.bodyGroup.scale.y = THREE.MathUtils.lerp(
      this.bodyGroup.scale.y,
      targetScaleY,
      Math.min(1, dt * 18)
    );

    for (let i = 0; i < this.legs.length; i++) {
      this.legs[i].rotation.x = Math.sin(this.elapsed * 12 + i) * 0.14;
    }

    this.shieldMesh.visible = options.hasShield && !immortal;
    if (this.shieldMesh.visible) {
      const pulse = 1 + Math.sin(this.elapsed * 8) * 0.06;
      this.shieldMesh.scale.setScalar(pulse);
    }

    this.magnetRing.visible = options.hasMagnet;
    if (options.hasMagnet) {
      this.magnetRing.rotation.z += dt * 4.5;
      this.magnetRing.position.y = Math.sin(this.elapsed * 6) * 0.12;
    }

    this.speedAura.visible = options.hasSpeedBoost;
    if (options.hasSpeedBoost) {
      this.speedAura.rotation.z += dt * 10;
      const pulse = 1 + Math.sin(this.elapsed * 18) * 0.08;
      this.speedAura.scale.set(pulse, pulse, 1 + Math.sin(this.elapsed * 14) * 0.12);
    }

    this.immortalityAura.visible = immortal;
    if (immortal) {
      this.immortalityAura.rotation.y += dt * 3.8;
      this.immortalityAura.rotation.x += dt * 2.1;
      const pulse = 1 + Math.sin(this.elapsed * 12) * 0.07;
      this.immortalityAura.scale.setScalar(pulse);
      this.flyLight.color.setHex(0xffe97a);
      this.flyLight.intensity = 3.6;
    } else if (options.hasSpeedBoost) {
      this.flyLight.color.setHex(0x5cf5ff);
      this.flyLight.intensity = 3.2;
    } else {
      this.flyLight.color.setHex(0x8ff5d4);
      this.flyLight.intensity = 2.2;
    }

    if (options.invulnFlash && !immortal) {
      this.bodyGroup.visible = Math.floor(this.elapsed * 20) % 2 === 0;
    } else {
      this.bodyGroup.visible = true;
    }

    if (options.stumbleFlash) {
      this.bodyGroup.rotation.y = Math.sin(this.elapsed * 32) * 0.22;
    } else {
      this.bodyGroup.rotation.y = THREE.MathUtils.lerp(this.bodyGroup.rotation.y, 0, Math.min(1, dt * 10));
    }
  }
}
