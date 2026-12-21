import * as THREE from 'three';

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
