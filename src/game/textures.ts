import * as THREE from 'three';

export interface ProceduralTextures {
  ground: THREE.CanvasTexture;
  desertGround: THREE.CanvasTexture;
  snowGround: THREE.CanvasTexture;
  autumnGround: THREE.CanvasTexture;
  hellGround: THREE.CanvasTexture;
  bark: THREE.CanvasTexture;
  woodEnd: THREE.CanvasTexture;
  moss: THREE.CanvasTexture;
  firefly: THREE.CanvasTexture;
}

let cached: ProceduralTextures | null = null;

function createGroundTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Bright sunlit emerald-moss forest meadow (tileable in 360°)
  ctx.fillStyle = '#2c6134';
  ctx.fillRect(0, 0, 512, 512);

  // Soft sun-dappled lighter grass & clover patches
  for (let i = 0; i < 65; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 24 + Math.random() * 58;
    const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
    if (i % 3 === 0) {
      grad.addColorStop(0, 'rgba(92, 160, 74, 0.35)');
      grad.addColorStop(1, 'rgba(92, 160, 74, 0)');
    } else if (i % 3 === 1) {
      grad.addColorStop(0, 'rgba(34, 82, 42, 0.3)');
      grad.addColorStop(1, 'rgba(34, 82, 42, 0)');
    } else {
      grad.addColorStop(0, 'rgba(138, 128, 80, 0.22)');
      grad.addColorStop(1, 'rgba(138, 128, 80, 0)');
    }
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine organic grass blades & mossy speckles
  for (let i = 0; i < 4200; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 1 + Math.random() * 2.5;
    const pick = Math.random();
    if (pick < 0.42) ctx.fillStyle = 'rgba(58, 126, 58, 0.46)';
    else if (pick < 0.78) ctx.fillStyle = 'rgba(30, 74, 38, 0.42)';
    else ctx.fillStyle = 'rgba(128, 108, 72, 0.28)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tiny sunlit wildflowers (cream, gold, pale sky-blue)
  const flowerColors = ['#fff7d6', '#ffe066', '#b8e8ff', '#ffd6e7'];
  for (let i = 0; i < 95; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    ctx.fillStyle = flowerColors[i % flowerColors.length];
    ctx.beginPath();
    ctx.arc(x, y, 1.5 + Math.random() * 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBarkTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Sunlit chestnut bark
  ctx.fillStyle = '#593d2b';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 160; i++) {
    const x = Math.random() * 256;
    const w = 2 + Math.random() * 7;
    const shade = Math.random();
    if (shade < 0.32) ctx.fillStyle = 'rgba(42, 26, 16, 0.58)';
    else if (shade < 0.72) ctx.fillStyle = 'rgba(116, 82, 54, 0.52)';
    else ctx.fillStyle = 'rgba(148, 108, 72, 0.42)';
    ctx.fillRect(x, 0, w, 256);
  }

  for (let i = 0; i < 200; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    ctx.fillStyle = 'rgba(30, 18, 10, 0.45)';
    ctx.fillRect(x, y, 4 + Math.random() * 14, 1.5 + Math.random() * 2.5);
  }

  // Vibrant sunlit green moss streaks
  for (let i = 0; i < 48; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 6 + Math.random() * 14;
    const grad = ctx.createRadialGradient(x, y, 1, x, y, r);
    grad.addColorStop(0, 'rgba(72, 152, 64, 0.65)');
    grad.addColorStop(1, 'rgba(72, 152, 64, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWoodEndTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#b48758';
  ctx.fillRect(0, 0, 256, 256);

  const cx = 128;
  const cy = 128;
  for (let r = 120; r > 6; r -= 7) {
    ctx.strokeStyle = r % 14 === 0 ? 'rgba(78, 50, 28, 0.58)' : 'rgba(210, 168, 114, 0.52)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(cx, cy, r + (Math.random() - 0.5) * 2, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(56, 34, 18, 0.6)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.random() * 0.4;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * 110, cy + Math.sin(a) * 110);
    ctx.stroke();
  }

  ctx.strokeStyle = '#3d2618';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(cx, cy, 121, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMossTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#387a3d';
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 600; i++) {
    const x = Math.random() * 128;
    const y = Math.random() * 128;
    ctx.fillStyle = Math.random() > 0.45 ? 'rgba(104, 184, 84, 0.55)' : 'rgba(34, 82, 38, 0.55)';
    ctx.beginPath();
    ctx.arc(x, y, 1.5 + Math.random() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFireflyTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255, 254, 224, 1)');
  grad.addColorStop(0.32, 'rgba(255, 232, 132, 0.85)');
  grad.addColorStop(0.68, 'rgba(255, 214, 102, 0.28)');
  grad.addColorStop(1, 'rgba(255, 214, 102, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createDesertGroundTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Warm golden-ochre desert sand
  ctx.fillStyle = '#dfae62';
  ctx.fillRect(0, 0, 512, 512);

  // Wind-swept dune ripples
  for (let y = 0; y < 512; y += 22) {
    ctx.strokeStyle = y % 44 === 0 ? 'rgba(255, 232, 178, 0.34)' : 'rgba(176, 122, 54, 0.28)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    for (let x = 0; x <= 512; x += 32) {
      const wy = y + Math.sin((x / 512) * Math.PI * 4) * 5;
      if (x === 0) ctx.moveTo(x, wy);
      else ctx.lineTo(x, wy);
    }
    ctx.stroke();
  }

  // Sun-bleached sand patches
  for (let i = 0; i < 45; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 20 + Math.random() * 54;
    const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
    grad.addColorStop(0, i % 2 === 0 ? 'rgba(255, 234, 186, 0.28)' : 'rgba(182, 124, 52, 0.22)');
    grad.addColorStop(1, 'rgba(223, 174, 98, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tiny sandstone grains & pebbles
  for (let i = 0; i < 3200; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255, 240, 200, 0.4)' : 'rgba(148, 96, 42, 0.34)';
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createAutumnGroundTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Rich mossy olive-gold autumn forest floor
  ctx.fillStyle = '#4a5c28';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 55; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 24 + Math.random() * 52;
    const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
    grad.addColorStop(0, i % 2 === 0 ? 'rgba(130, 108, 42, 0.3)' : 'rgba(66, 78, 30, 0.32)');
    grad.addColorStop(1, 'rgba(74, 92, 40, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Scattered fallen orange, russet & golden leaves
  const leafPalette = ['#d96b27', '#e8a331', '#b83b2e', '#f2c14e', '#8c4a27'];
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    ctx.fillStyle = leafPalette[i % leafPalette.length];
    ctx.beginPath();
    ctx.ellipse(x, y, 3.2 + Math.random() * 2.5, 1.8 + Math.random() * 1.4, Math.random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSnowGroundTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Crisp bright fresh snow base
  ctx.fillStyle = '#e7f2fa';
  ctx.fillRect(0, 0, 512, 512);

  // Soft pale-blue wind drifts
  for (let i = 0; i < 52; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 24 + Math.random() * 64;
    const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
    grad.addColorStop(0, i % 2 === 0 ? 'rgba(182, 214, 240, 0.34)' : 'rgba(255, 255, 255, 0.65)');
    grad.addColorStop(1, 'rgba(231, 242, 250, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sparkling ice glints
  for (let i = 0; i < 1600; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    ctx.fillStyle = Math.random() > 0.45 ? 'rgba(255, 255, 255, 0.85)' : 'rgba(148, 206, 242, 0.45)';
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createHellGroundTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Molten lava bed showing cleanly between dark castle flagstones!
  ctx.fillStyle = '#ff4514';
  ctx.fillRect(0, 0, 512, 512);

  // Inner bright amber-gold molten glow in seams
  ctx.strokeStyle = '#ffae24';
  ctx.lineWidth = 4;
  const rows = 8;
  const cols = 4;
  const tileH = 512 / rows;
  const tileW = 512 / cols;

  for (let r = 0; r < rows; r++) {
    const offsetX = r % 2 === 0 ? 0 : tileW / 2;
    for (let c = -1; c <= cols; c++) {
      const tx = c * tileW + offsetX;
      const ty = r * tileH;
      const gap = 7;

      // Glowing seam halo
      ctx.strokeStyle = r % 3 === 0 ? '#fff08a' : '#ffae24';
      ctx.lineWidth = 4;
      ctx.strokeRect(tx + gap * 0.5, ty + gap * 0.5, tileW - gap, tileH - gap);

      // Staggered dark obsidian volcanic castle masonry stone block
      ctx.fillStyle = (r + c) % 2 === 0 ? '#24171d' : '#2f1f27';
      ctx.fillRect(tx + gap, ty + gap, tileW - gap * 2, tileH - gap * 2);

      // Subtle beveled top edge highlight
      ctx.fillStyle = 'rgba(255, 130, 60, 0.08)';
      ctx.fillRect(tx + gap, ty + gap, tileW - gap * 2, 6);
    }
  }

  // Volcanic cinder & ember flecks across flagstones
  for (let i = 0; i < 1400; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    ctx.fillStyle = Math.random() > 0.84 ? 'rgba(255, 174, 36, 0.6)' : 'rgba(12, 7, 10, 0.42)';
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function getTextures(): ProceduralTextures {
  if (!cached) {
    cached = {
      ground: createGroundTexture(),
      desertGround: createDesertGroundTexture(),
      snowGround: createSnowGroundTexture(),
      autumnGround: createAutumnGroundTexture(),
      hellGround: createHellGroundTexture(),
      bark: createBarkTexture(),
      woodEnd: createWoodEndTexture(),
      moss: createMossTexture(),
      firefly: createFireflyTexture(),
    };
  }
  return cached;
}
