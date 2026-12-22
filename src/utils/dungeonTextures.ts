import * as THREE from 'three';
import type { FloorBiome } from '../types/game';

export interface BiomeFloorTextureSet {
  baseMap: THREE.CanvasTexture;
  baseBump: THREE.CanvasTexture;
  detailMap: THREE.CanvasTexture;
  detailBump: THREE.CanvasTexture;
  roughness: number;
  metalness: number;
  bumpScale: number;
  dispose: () => void;
}

export interface DungeonTextureSet {
  floorMap: THREE.CanvasTexture;
  floorBump: THREE.CanvasTexture;
  wallMap: THREE.CanvasTexture;
  wallBump: THREE.CanvasTexture;
  blockMap: THREE.CanvasTexture;
  blockBump: THREE.CanvasTexture;
  pillarMap: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(size = 256): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function toTexture(canvas: HTMLCanvasElement, isColor: boolean): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

function addGrain(ctx: CanvasRenderingContext2D, size: number, amount: number, seedStart = 1) {
  let seed = seedStart;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 1600; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 1 + rand() * 3;
    const h = 1 + rand() * 3;
    const bright = rand() > 0.5;
    ctx.fillStyle = bright
      ? `rgba(255,255,255,${(rand() * amount).toFixed(3)})`
      : `rgba(0,0,0,${(rand() * amount * 1.25).toFixed(3)})`;
    ctx.fillRect(x, y, w, h);
  }
}

export function createDungeonTextures(): DungeonTextureSet {
  const S = 256;

  // 1. Flagstone Floor (neutral bright grayscale so instanceColor tints cleanly)
  const [floorCanvas, fCtx] = makeCanvas(S);
  fCtx.fillStyle = '#d4d8e0';
  fCtx.fillRect(0, 0, S, S);
  // Subtle slab bevel border
  fCtx.strokeStyle = '#7c8394';
  fCtx.lineWidth = 10;
  fCtx.strokeRect(5, 5, S - 10, S - 10);
  fCtx.strokeStyle = '#eef2f7';
  fCtx.lineWidth = 3;
  fCtx.strokeRect(12, 12, S - 24, S - 24);
  // Subtle cross-joint & weathered crack
  fCtx.strokeStyle = 'rgba(40,46,60,0.28)';
  fCtx.lineWidth = 2;
  fCtx.beginPath();
  fCtx.moveTo(18, 92);
  fCtx.lineTo(74, 108);
  fCtx.lineTo(110, 96);
  fCtx.stroke();
  addGrain(fCtx, S, 0.08, 17);

  const [floorBumpCanvas, fbCtx] = makeCanvas(S);
  fbCtx.fillStyle = '#c8c8c8';
  fbCtx.fillRect(0, 0, S, S);
  fbCtx.strokeStyle = '#222222';
  fbCtx.lineWidth = 12;
  fbCtx.strokeRect(4, 4, S - 8, S - 8);
  fbCtx.strokeStyle = '#404040';
  fbCtx.lineWidth = 2;
  fbCtx.beginPath();
  fbCtx.moveTo(18, 92);
  fbCtx.lineTo(74, 108);
  fbCtx.lineTo(110, 96);
  fbCtx.stroke();
  addGrain(fbCtx, S, 0.12, 17);

  // 2. Dungeon Wall Ashlar Masonry
  const [wallCanvas, wCtx] = makeCanvas(S);
  wCtx.fillStyle = '#c9cfd8';
  wCtx.fillRect(0, 0, S, S);
  const rows = 4;
  const rowH = S / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const offset = (r % 2) * (S / 4);
    for (let c = -1; c < 3; c++) {
      const x = c * (S / 2) + offset;
      const shade = 195 + ((r * 13 + c * 29) % 24);
      wCtx.fillStyle = `rgb(${shade},${shade},${shade + 6})`;
      wCtx.fillRect(x + 3, y + 3, S / 2 - 6, rowH - 6);
      // Top highlight
      wCtx.fillStyle = 'rgba(255,255,255,0.22)';
      wCtx.fillRect(x + 4, y + 4, S / 2 - 8, 5);
      // Bottom shadow
      wCtx.fillStyle = 'rgba(0,0,0,0.24)';
      wCtx.fillRect(x + 4, y + rowH - 8, S / 2 - 8, 5);
    }
  }
  addGrain(wCtx, S, 0.09, 43);

  const [wallBumpCanvas, wbCtx] = makeCanvas(S);
  wbCtx.fillStyle = '#202020';
  wbCtx.fillRect(0, 0, S, S);
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const offset = (r % 2) * (S / 4);
    for (let c = -1; c < 3; c++) {
      const x = c * (S / 2) + offset;
      wbCtx.fillStyle = '#d4d4d4';
      wbCtx.fillRect(x + 4, y + 4, S / 2 - 8, rowH - 8);
    }
  }
  addGrain(wbCtx, S, 0.12, 43);

  // 3. Movable Carved Stone Block (distinct chiseled frame + iron rivets + rune diamond)
  const [blockCanvas, bCtx] = makeCanvas(S);
  bCtx.fillStyle = '#cbd5e1';
  bCtx.fillRect(0, 0, S, S);
  // Outer bevel
  bCtx.strokeStyle = '#64748b';
  bCtx.lineWidth = 14;
  bCtx.strokeRect(7, 7, S - 14, S - 14);
  // Inner recessed panel
  bCtx.fillStyle = '#b4c0cf';
  bCtx.fillRect(28, 28, S - 56, S - 56);
  bCtx.strokeStyle = '#f1f5f9';
  bCtx.lineWidth = 4;
  bCtx.strokeRect(28, 28, S - 56, S - 56);
  // Carved center diamond emblem
  bCtx.strokeStyle = '#475569';
  bCtx.lineWidth = 7;
  bCtx.beginPath();
  bCtx.moveTo(S / 2, 54);
  bCtx.lineTo(S - 54, S / 2);
  bCtx.lineTo(S / 2, S - 54);
  bCtx.lineTo(54, S / 2);
  bCtx.closePath();
  bCtx.stroke();
  // Corner iron rivets
  const rivets = [
    [20, 20],
    [S - 20, 20],
    [20, S - 20],
    [S - 20, S - 20],
  ];
  for (const [rx, ry] of rivets) {
    bCtx.fillStyle = '#334155';
    bCtx.beginPath();
    bCtx.arc(rx, ry, 7, 0, Math.PI * 2);
    bCtx.fill();
    bCtx.fillStyle = '#e2e8f0';
    bCtx.beginPath();
    bCtx.arc(rx - 2, ry - 2, 2.5, 0, Math.PI * 2);
    bCtx.fill();
  }
  addGrain(bCtx, S, 0.08, 91);

  const [blockBumpCanvas, bbCtx] = makeCanvas(S);
  bbCtx.fillStyle = '#c4c4c4';
  bbCtx.fillRect(0, 0, S, S);
  bbCtx.strokeStyle = '#1f1f1f';
  bbCtx.lineWidth = 14;
  bbCtx.strokeRect(7, 7, S - 14, S - 14);
  bbCtx.fillStyle = '#909090';
  bbCtx.fillRect(30, 30, S - 60, S - 60);
  bbCtx.strokeStyle = '#262626';
  bbCtx.lineWidth = 8;
  bbCtx.beginPath();
  bbCtx.moveTo(S / 2, 54);
  bbCtx.lineTo(S - 54, S / 2);
  bbCtx.lineTo(S / 2, S - 54);
  bbCtx.lineTo(54, S / 2);
  bbCtx.closePath();
  bbCtx.stroke();
  addGrain(bbCtx, S, 0.14, 91);

  // 4. Obsidian Pillar Fluted Crystal Texture
  const [pillarCanvas, pCtx] = makeCanvas(S);
  pCtx.fillStyle = '#c8c4d8';
  pCtx.fillRect(0, 0, S, S);
  for (let i = 0; i < 8; i++) {
    const x = i * (S / 8);
    const grad = pCtx.createLinearGradient(x, 0, x + S / 8, 0);
    grad.addColorStop(0, '#88809c');
    grad.addColorStop(0.5, '#ece8f8');
    grad.addColorStop(1, '#78708c');
    pCtx.fillStyle = grad;
    pCtx.fillRect(x, 0, S / 8, S);
  }
  pCtx.strokeStyle = 'rgba(255,255,255,0.35)';
  pCtx.lineWidth = 5;
  pCtx.strokeRect(6, 6, S - 12, S - 12);
  addGrain(pCtx, S, 0.06, 127);

  const floorMap = toTexture(floorCanvas, true);
  const floorBump = toTexture(floorBumpCanvas, false);
  const wallMap = toTexture(wallCanvas, true);
  const wallBump = toTexture(wallBumpCanvas, false);
  const blockMap = toTexture(blockCanvas, true);
  const blockBump = toTexture(blockBumpCanvas, false);
  const pillarMap = toTexture(pillarCanvas, true);

  return {
    floorMap,
    floorBump,
    wallMap,
    wallBump,
    blockMap,
    blockBump,
    pillarMap,
    dispose: () => {
      floorMap.dispose();
      floorBump.dispose();
      wallMap.dispose();
      wallBump.dispose();
      blockMap.dispose();
      blockBump.dispose();
      pillarMap.dispose();
    },
  };
}

function drawCrack(
  ctx: CanvasRenderingContext2D,
  points: Array<[number, number]>,
  color: string,
  width: number
) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  points.forEach(([x, y], idx) => {
    if (idx === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();
}

function drawOrganicBlotch(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string,
  seedStart: number
) {
  let seed = seedStart;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  ctx.fillStyle = color;
  for (let i = 0; i < 16; i++) {
    const ang = rand() * Math.PI * 2;
    const dist = rand() * radius * 0.7;
    const r = radius * (0.22 + rand() * 0.42);
    ctx.beginPath();
    ctx.arc(cx + Math.cos(ang) * dist, cy + Math.sin(ang) * dist, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function createBiomeFloorTextures(biome: FloorBiome): BiomeFloorTextureSet {
  const S = 256;
  const [baseCanvas, bCtx] = makeCanvas(S);
  const [baseBumpCanvas, bbCtx] = makeCanvas(S);
  const [detailCanvas, dCtx] = makeCanvas(S);
  const [detailBumpCanvas, dbCtx] = makeCanvas(S);

  const drawBaseFlagstone = (
    ctx: CanvasRenderingContext2D,
    bumpCtx: CanvasRenderingContext2D,
    baseColor: string,
    mortarColor: string,
    highlightColor: string,
    grainAmt: number,
    seed: number
  ) => {
    ctx.fillStyle = baseColor;
    ctx.fillRect(0, 0, S, S);
    ctx.strokeStyle = mortarColor;
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, S - 10, S - 10);
    ctx.strokeStyle = highlightColor;
    ctx.lineWidth = 3;
    ctx.strokeRect(12, 12, S - 24, S - 24);
    addGrain(ctx, S, grainAmt, seed);

    bumpCtx.fillStyle = '#c8c8c8';
    bumpCtx.fillRect(0, 0, S, S);
    bumpCtx.strokeStyle = '#222222';
    bumpCtx.lineWidth = 12;
    bumpCtx.strokeRect(4, 4, S - 8, S - 8);
    addGrain(bumpCtx, S, grainAmt * 1.4, seed);
  };

  let roughness = 0.84;
  let metalness = 0.08;
  let bumpScale = 0.045;

  if (biome === 'courtyard' || biome === 'astral') {
    // Weathered castle flagstones with cracks, earthy dirt smudges, and emerald moss patches
    roughness = biome === 'astral' ? 0.66 : 0.88;
    metalness = biome === 'astral' ? 0.16 : 0.06;
    bumpScale = 0.055;

    drawBaseFlagstone(bCtx, bbCtx, '#d6dae2', '#7a8294', '#eef2f8', 0.085, 19);
    // Subtle corner wear on base tile
    drawOrganicBlotch(bCtx, 28, 224, 18, 'rgba(92, 76, 58, 0.16)', 31);

    drawBaseFlagstone(dCtx, dbCtx, '#d2d6de', '#6f7788', '#eaedf5', 0.095, 29);
    // Warm dirt smudges near edges
    drawOrganicBlotch(dCtx, 42, 206, 36, 'rgba(104, 82, 56, 0.34)', 71);
    drawOrganicBlotch(dCtx, 206, 48, 28, 'rgba(96, 78, 54, 0.28)', 83);
    // Branching weathered stone cracks
    const crackA: Array<[number, number]> = [
      [14, 88],
      [62, 102],
      [112, 94],
      [158, 122],
      [196, 114],
    ];
    const crackB: Array<[number, number]> = [
      [112, 94],
      [130, 56],
      [148, 32],
    ];
    drawCrack(dCtx, crackA, 'rgba(28, 33, 44, 0.52)', 3);
    drawCrack(dCtx, crackB, 'rgba(28, 33, 44, 0.42)', 2);
    drawCrack(dbCtx, crackA, '#1e1e1e', 4);
    drawCrack(dbCtx, crackB, '#2a2a2a', 3);

    // Emerald-olive moss tufts creeping from slab seams & cracks
    drawOrganicBlotch(dCtx, 26, 30, 30, 'rgba(84, 168, 92, 0.56)', 101);
    drawOrganicBlotch(dCtx, 32, 34, 18, 'rgba(134, 212, 116, 0.48)', 113);
    drawOrganicBlotch(dCtx, 220, 216, 26, 'rgba(74, 152, 84, 0.46)', 127);
    drawOrganicBlotch(dCtx, 110, 96, 14, 'rgba(92, 174, 98, 0.42)', 139);

    if (biome === 'astral') {
      // Celestial gold/violet starlight shimmer along the fissures for the Secret Courtyard
      drawCrack(dCtx, crackA, 'rgba(216, 180, 254, 0.65)', 1.6);
      drawCrack(dCtx, crackB, 'rgba(250, 204, 21, 0.6)', 1.4);
    }
  } else if (biome === 'obsidian') {
    // Glossy volcanic basalt / obsidian tiles with glassy fractures & subtle ember veins
    roughness = 0.44;
    metalness = 0.28;
    bumpScale = 0.05;

    drawBaseFlagstone(bCtx, bbCtx, '#c6c0d6', '#564c6b', '#ece6fa', 0.055, 41);
    // Subtle diagonal volcanic sheen band
    const grad = bCtx.createLinearGradient(0, 0, S, S);
    grad.addColorStop(0, 'rgba(255,255,255,0.08)');
    grad.addColorStop(0.5, 'rgba(255,255,255,0)');
    grad.addColorStop(1, 'rgba(255,255,255,0.06)');
    bCtx.fillStyle = grad;
    bCtx.fillRect(10, 10, S - 20, S - 20);

    drawBaseFlagstone(dCtx, dbCtx, '#c0b8d0', '#4d4261', '#e5ddf8', 0.065, 53);
    // Volcanic ash smudges
    drawOrganicBlotch(dCtx, 194, 190, 38, 'rgba(30, 22, 42, 0.34)', 67);
    // Sharp obsidian glass fractures with faint glowing ember-rose mineral veins
    const fracA: Array<[number, number]> = [
      [20, 44],
      [78, 84],
      [134, 72],
      [194, 142],
      [238, 168],
    ];
    const fracB: Array<[number, number]> = [
      [134, 72],
      [152, 138],
      [118, 214],
    ];
    drawCrack(dCtx, fracA, 'rgba(24, 14, 34, 0.65)', 4);
    drawCrack(dCtx, fracB, 'rgba(24, 14, 34, 0.55)', 3);
    drawCrack(dCtx, fracA, 'rgba(251, 113, 133, 0.55)', 1.4);
    drawCrack(dCtx, fracB, 'rgba(216, 180, 254, 0.45)', 1.2);
    drawCrack(dbCtx, fracA, '#141414', 4.5);
    drawCrack(dbCtx, fracB, '#1c1c1c', 3.5);
  } else if (biome === 'labyrinth') {
    // Sun-baked sandstone slabs with erosion pits, carved border & drifting golden sand
    roughness = 0.9;
    metalness = 0.04;
    bumpScale = 0.06;

    drawBaseFlagstone(bCtx, bbCtx, '#ddd4c4', '#8e7e68', '#f5efe2', 0.11, 61);
    // Subtle carved inner sandstone border
    bCtx.strokeStyle = 'rgba(116, 94, 66, 0.22)';
    bCtx.lineWidth = 3;
    bCtx.strokeRect(28, 28, S - 56, S - 56);

    drawBaseFlagstone(dCtx, dbCtx, '#d9cebc', '#85745e', '#f2eadc', 0.12, 73);
    dCtx.strokeStyle = 'rgba(116, 94, 66, 0.24)';
    dCtx.lineWidth = 3;
    dCtx.strokeRect(28, 28, S - 56, S - 56);

    // Wind-blown sand drift pockets in corners & seams
    drawOrganicBlotch(dCtx, 38, 212, 42, 'rgba(245, 208, 132, 0.45)', 89);
    drawOrganicBlotch(dCtx, 214, 42, 34, 'rgba(235, 192, 114, 0.38)', 97);
    // Dry sandstone fissures
    const sandCrack: Array<[number, number]> = [
      [18, 140],
      [82, 128],
      [136, 158],
      [212, 146],
    ];
    drawCrack(dCtx, sandCrack, 'rgba(72, 54, 34, 0.5)', 3);
    drawCrack(dbCtx, sandCrack, '#1c1c1c', 4);
    // Pitted sandstone erosion flecks
    drawOrganicBlotch(dCtx, 150, 84, 18, 'rgba(84, 64, 42, 0.24)', 107);
  } else if (biome === 'frost') {
    // Crystalline glacial ice & frosted slate with white fracture lines & snow rime
    roughness = 0.28;
    metalness = 0.18;
    bumpScale = 0.04;

    drawBaseFlagstone(bCtx, bbCtx, '#d6e6f2', '#6a8ca8', '#f2f9ff', 0.06, 79);
    // Subtle icy specular streak
    const iceGrad = bCtx.createLinearGradient(0, S, S, 0);
    iceGrad.addColorStop(0, 'rgba(255,255,255,0)');
    iceGrad.addColorStop(0.45, 'rgba(224,242,254,0.22)');
    iceGrad.addColorStop(0.55, 'rgba(255,255,255,0.06)');
    iceGrad.addColorStop(1, 'rgba(255,255,255,0)');
    bCtx.fillStyle = iceGrad;
    bCtx.fillRect(10, 10, S - 20, S - 20);

    drawBaseFlagstone(dCtx, dbCtx, '#d2e4f2', '#6184a2', '#f4fbff', 0.07, 83);
    // Frosted snow-rime patches tucked in corners
    drawOrganicBlotch(dCtx, 36, 36, 36, 'rgba(240, 249, 255, 0.62)', 131);
    drawOrganicBlotch(dCtx, 214, 212, 32, 'rgba(224, 242, 254, 0.52)', 137);
    // Crisp white-blue glacial ice fractures
    const iceCrackA: Array<[number, number]> = [
      [26, 178],
      [94, 134],
      [148, 148],
      [226, 86],
    ];
    const iceCrackB: Array<[number, number]> = [
      [94, 134],
      [118, 64],
      [164, 34],
    ];
    drawCrack(dCtx, iceCrackA, 'rgba(30, 64, 98, 0.36)', 3.2);
    drawCrack(dCtx, iceCrackA, 'rgba(240, 249, 255, 0.85)', 1.5);
    drawCrack(dCtx, iceCrackB, 'rgba(224, 242, 254, 0.72)', 1.4);
    drawCrack(dbCtx, iceCrackA, '#242424', 3.5);
    drawCrack(dbCtx, iceCrackB, '#303030', 2.5);
  } else {
    // Citadel: Royal dark-fantasy slate inlaid with weathered gold trim, scorch marks & arcane cracks
    roughness = 0.56;
    metalness = 0.24;
    bumpScale = 0.05;

    drawBaseFlagstone(bCtx, bbCtx, '#cfc8dc', '#5f5474', '#ebe5f5', 0.07, 97);
    bCtx.strokeStyle = 'rgba(250, 204, 21, 0.24)';
    bCtx.lineWidth = 2.5;
    bCtx.strokeRect(24, 24, S - 48, S - 48);

    drawBaseFlagstone(dCtx, dbCtx, '#c9c0d8', '#564a6c', '#e6dff2', 0.08, 103);
    // Weathered gold filigree border & corner diamond
    dCtx.strokeStyle = 'rgba(250, 204, 21, 0.36)';
    dCtx.lineWidth = 2.5;
    dCtx.strokeRect(24, 24, S - 48, S - 48);
    // Dragonfire scorch smudge
    drawOrganicBlotch(dCtx, 176, 172, 42, 'rgba(28, 18, 36, 0.36)', 149);
    // Cracked citadel slate with faint arcane violet glow
    const citCrack: Array<[number, number]> = [
      [34, 62],
      [98, 112],
      [154, 106],
      [212, 168],
    ];
    drawCrack(dCtx, citCrack, 'rgba(26, 18, 38, 0.58)', 3.2);
    drawCrack(dCtx, citCrack, 'rgba(192, 132, 252, 0.45)', 1.2);
    drawCrack(dbCtx, citCrack, '#1a1a1a', 4);
  }

  const baseMap = toTexture(baseCanvas, true);
  const baseBump = toTexture(baseBumpCanvas, false);
  const detailMap = toTexture(detailCanvas, true);
  const detailBump = toTexture(detailBumpCanvas, false);

  return {
    baseMap,
    baseBump,
    detailMap,
    detailBump,
    roughness,
    metalness,
    bumpScale,
    dispose: () => {
      baseMap.dispose();
      baseBump.dispose();
      detailMap.dispose();
      detailBump.dispose();
    },
  };
}

export function createSoftGlowTexture(): THREE.CanvasTexture {
  const S = 128;
  const [canvas, ctx] = makeCanvas(S);
  const grad = ctx.createRadialGradient(S / 2, S / 2, 4, S / 2, S / 2, S / 2 - 2);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  grad.addColorStop(0.38, 'rgba(255, 255, 255, 0.52)');
  grad.addColorStop(0.72, 'rgba(255, 255, 255, 0.14)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, S, S);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
