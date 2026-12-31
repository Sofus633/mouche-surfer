import * as THREE from 'three';
import type { HatId } from '../shop';

export function createHatMesh(hatId: HatId): THREE.Group {
  const g = new THREE.Group();
  if (hatId === 'none') return g;

  switch (hatId) {
    case 'velvet_tophat': {
      const velvetMat = new THREE.MeshStandardMaterial({
        color: 0x7d2652,
        emissive: 0x330c22,
        emissiveIntensity: 0.35,
        roughness: 0.68,
      });
      const ribbonMat = new THREE.MeshStandardMaterial({
        color: 0xf4c44e,
        emissive: 0x6e4a0c,
        emissiveIntensity: 0.45,
        metalness: 0.45,
        roughness: 0.32,
      });
      const buckleMat = new THREE.MeshStandardMaterial({
        color: 0xfff0a8,
        emissive: 0x997015,
        emissiveIntensity: 0.65,
        metalness: 0.85,
        roughness: 0.2,
      });
      const featherMat = new THREE.MeshStandardMaterial({
        color: 0x5ef2a5,
        emissive: 0x1e8f58,
        emissiveIntensity: 0.55,
        roughness: 0.4,
        side: THREE.DoubleSide,
      });

      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.94, 0.1, 20), velvetMat);
      brim.castShadow = true;
      g.add(brim);

      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.5, 0.74, 18), velvetMat);
      crown.position.y = 0.4;
      crown.castShadow = true;
      g.add(crown);

      const topCap = new THREE.Mesh(
        new THREE.SphereGeometry(0.6, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.38),
        velvetMat
      );
      topCap.position.y = 0.66;
      topCap.scale.y = 0.35;
      g.add(topCap);

      const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.545, 0.525, 0.16, 18), ribbonMat);
      ribbon.position.y = 0.14;
      g.add(ribbon);

      for (const zSign of [-1, 1]) {
        const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.08), buckleMat);
        buckle.position.set(0, 0.15, zSign * 0.53);
        g.add(buckle);
      }

      const feather = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.72, 5), featherMat);
      feather.scale.set(1.0, 1.0, 0.25);
      feather.position.set(0.46, 0.52, 0.12);
      feather.rotation.z = -0.58;
      feather.rotation.x = 0.22;
      g.add(feather);
      break;
    }

    case 'crown': {
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xffd54f,
        emissive: 0x9c6b08,
        emissiveIntensity: 0.45,
        metalness: 0.88,
        roughness: 0.18,
      });
      const rubyMat = new THREE.MeshStandardMaterial({
        color: 0xe63946,
        emissive: 0x7d1122,
        emissiveIntensity: 0.6,
        metalness: 0.3,
        roughness: 0.15,
      });
      const emeraldMat = new THREE.MeshStandardMaterial({
        color: 0x2ec4b6,
        emissive: 0x0d5c56,
        emissiveIntensity: 0.6,
        metalness: 0.3,
        roughness: 0.15,
      });

      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.6, 0.34, 18), goldMat);
      band.position.y = 0.17;
      band.castShadow = true;
      g.add(band);

      const baseRim = new THREE.Mesh(new THREE.TorusGeometry(0.61, 0.055, 8, 20), goldMat);
      baseRim.rotation.x = Math.PI / 2;
      baseRim.position.y = 0.04;
      g.add(baseRim);

      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const px = Math.cos(a) * 0.62;
        const pz = Math.sin(a) * 0.62;

        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.44, 5), goldMat);
        spike.position.set(px, 0.52, pz);
        spike.rotation.z = -Math.cos(a) * 0.16;
        spike.rotation.x = Math.sin(a) * 0.16;
        g.add(spike);

        const tipBall = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), goldMat);
        tipBall.position.set(px * 1.07, 0.74, pz * 1.07);
        g.add(tipBall);

        const gem = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.09, 0),
          i % 2 === 0 ? rubyMat : emeraldMat
        );
        gem.position.set(Math.cos(a) * 0.66, 0.18, Math.sin(a) * 0.66);
        g.add(gem);
      }
      break;
    }

    case 'mushroom_cap': {
      const capMat = new THREE.MeshStandardMaterial({
        color: 0xd93838,
        emissive: 0x4f0a0a,
        emissiveIntensity: 0.25,
        roughness: 0.55,
      });
      const gillMat = new THREE.MeshStandardMaterial({
        color: 0xfff3dc,
        roughness: 0.85,
      });
      const spotMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xdde8ff,
        emissiveIntensity: 0.2,
        roughness: 0.45,
      });

      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.88, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.54),
        capMat
      );
      dome.scale.set(1.08, 0.72, 1.08);
      dome.position.y = 0.04;
      dome.castShadow = true;
      g.add(dome);

      const underside = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.84, 0.1, 18), gillMat);
      underside.position.y = 0.03;
      g.add(underside);

      const spots: [number, number, number, number][] = [
        [0, 0.64, 0, 0.15],
        [0.44, 0.44, 0.34, 0.13],
        [-0.48, 0.42, 0.28, 0.12],
        [0.36, 0.42, -0.44, 0.12],
        [-0.36, 0.45, -0.42, 0.13],
        [0.62, 0.24, -0.05, 0.1],
        [-0.64, 0.24, -0.08, 0.1],
        [0.05, 0.28, 0.68, 0.11],
      ];
      for (const [sx, sy, sz, sr] of spots) {
        const spot = new THREE.Mesh(new THREE.SphereGeometry(sr, 8, 8), spotMat);
        spot.position.set(sx, sy, sz);
        spot.scale.y = 0.55;
        g.add(spot);
      }
      break;
    }

    case 'explorer': {
      const khakiMat = new THREE.MeshStandardMaterial({
        color: 0xcbb282,
        roughness: 0.86,
      });
      const bandMat = new THREE.MeshStandardMaterial({
        color: 0x4f6d3a,
        roughness: 0.82,
      });
      const brassMat = new THREE.MeshStandardMaterial({
        color: 0xd9a84e,
        metalness: 0.8,
        roughness: 0.26,
      });
      const lensMat = new THREE.MeshStandardMaterial({
        color: 0x72f2ff,
        emissive: 0x1b8ca8,
        emissiveIntensity: 0.6,
        metalness: 0.2,
        roughness: 0.1,
      });

      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.02, 0.09, 20), khakiMat);
      brim.castShadow = true;
      g.add(brim);

      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.62, 0.48, 16), khakiMat);
      crown.position.y = 0.27;
      crown.castShadow = true;
      g.add(crown);

      const domeTop = new THREE.Mesh(
        new THREE.SphereGeometry(0.54, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.42),
        khakiMat
      );
      domeTop.position.y = 0.48;
      domeTop.scale.y = 0.42;
      g.add(domeTop);

      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.605, 0.625, 0.12, 16), bandMat);
      band.position.y = 0.14;
      g.add(band);

      for (const side of [-1, 1]) {
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.04, 8, 14), brassMat);
        rim.position.set(side * 0.2, 0.25, -0.58);
        g.add(rim);

        const lens = new THREE.Mesh(new THREE.CircleGeometry(0.14, 12), lensMat);
        lens.position.set(side * 0.2, 0.25, -0.6);
        lens.rotation.y = Math.PI;
        g.add(lens);
      }
      break;
    }

    case 'wizard': {
      const indigoMat = new THREE.MeshStandardMaterial({
        color: 0x2c236e,
        emissive: 0x160f42,
        emissiveIntensity: 0.45,
        roughness: 0.72,
      });
      const starMat = new THREE.MeshStandardMaterial({
        color: 0xffe066,
        emissive: 0xd99b00,
        emissiveIntensity: 0.85,
        metalness: 0.7,
        roughness: 0.22,
      });

      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.0, 0.08, 20), indigoMat);
      brim.castShadow = true;
      g.add(brim);

      const lowerCone = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.62, 0.72, 16), indigoMat);
      lowerCone.position.y = 0.38;
      lowerCone.castShadow = true;
      g.add(lowerCone);

      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.78, 14), indigoMat);
      tip.position.set(0.14, 0.98, 0.08);
      tip.rotation.z = -0.45;
      tip.rotation.x = 0.2;
      g.add(tip);

      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.6, 0.12, 16), starMat);
      band.position.y = 0.12;
      g.add(band);

      const starPositions: [number, number, number][] = [
        [0, 0.46, -0.49],
        [-0.38, 0.36, -0.3],
        [0.4, 0.42, 0.24],
        [0.12, 0.84, -0.22],
      ];
      for (const [sx, sy, sz] of starPositions) {
        const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), starMat);
        star.position.set(sx, sy, sz);
        g.add(star);
      }
      break;
    }

    case 'pirate': {
      const darkMat = new THREE.MeshStandardMaterial({
        color: 0x1d1c24,
        roughness: 0.76,
      });
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xf0b84e,
        emissive: 0x704d0a,
        emissiveIntensity: 0.35,
        metalness: 0.75,
        roughness: 0.26,
      });
      const ivoryMat = new THREE.MeshStandardMaterial({
        color: 0xfff8e7,
        emissive: 0x5c5340,
        emissiveIntensity: 0.25,
        roughness: 0.5,
      });

      const base = new THREE.Mesh(new THREE.SphereGeometry(0.56, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), darkMat);
      base.scale.set(1.05, 0.88, 0.92);
      base.castShadow = true;
      g.add(base);

      // Wide dramatic bicorne crescent brim
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.0, 0.42, 18), darkMat);
      brim.scale.set(1.08, 1.0, 0.32);
      brim.position.y = 0.22;
      brim.castShadow = true;
      g.add(brim);

      const trim = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.045, 8, 22, Math.PI), goldMat);
      trim.position.set(0, 0.26, -0.22);
      trim.scale.set(1.0, 0.38, 0.45);
      g.add(trim);

      const emblem = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), ivoryMat);
      emblem.position.set(0, 0.3, -0.32);
      emblem.scale.set(0.95, 1.0, 0.55);
      g.add(emblem);
      break;
    }

    case 'halo': {
      const haloMat = new THREE.MeshStandardMaterial({
        color: 0xfff3a1,
        emissive: 0xffc824,
        emissiveIntensity: 1.5,
        metalness: 0.65,
        roughness: 0.16,
      });
      const sparkleMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
      });

      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.075, 10, 26), haloMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.46;
      g.add(ring);

      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.4;
        const sparkle = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), sparkleMat);
        sparkle.position.set(Math.cos(a) * 0.72, 0.48 + (i % 2 === 0 ? 0.08 : -0.06), Math.sin(a) * 0.72);
        g.add(sparkle);
      }
      break;
    }
  }

  return g;
}
