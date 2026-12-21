import { DRAGON_CONFIGS, LEVELS } from '../data/levels';
import type { SoundController } from '../hooks/useSoundEngine';
import {
  TILE_BLOCK,
  TILE_FLOOR,
  TILE_WALL,
  type GameWorld,
  type HudSnapshot,
  type InputState,
  type PickupKind,
  type TileType,
} from '../types/game';

const STORAGE_KEY = 'dragon_trap_stars_v2';
const LEGACY_STORAGE_KEY = 'dragon_trap_stars';
const BEST_TIME_STORAGE_KEY = 'dragon_trap_best_times_v2';
const SECRET_STORAGE_KEY = 'dragon_trap_secret_unlocked_v2';
const ACHIEVEMENTS_STORAGE_KEY = 'dragon_trap_achievements_v2';

function loadSavedProgress(): {
  stars: Record<number, number>;
  bestTimes: Record<number, number>;
  completed: Set<number>;
  secretUnlocked: boolean;
  unlockedAchievements: Set<string>;
} {
  const stars: Record<number, number> = {};
  const bestTimes: Record<number, number> = {};
  const completed = new Set<number>();
  let secretUnlocked = false;
  const unlockedAchievements = new Set<string>();
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, number>;
      for (const [k, v] of Object.entries(parsed)) {
        const idx = Number(k);
        if (!Number.isNaN(idx) && typeof v === 'number') {
          stars[idx] = v;
          completed.add(idx);
        }
      }
    }
    const rawTimes = localStorage.getItem(BEST_TIME_STORAGE_KEY);
    if (rawTimes) {
      const parsedTimes = JSON.parse(rawTimes) as Record<string, number>;
      for (const [k, v] of Object.entries(parsedTimes)) {
        const idx = Number(k);
        if (!Number.isNaN(idx) && typeof v === 'number' && v > 0) {
          bestTimes[idx] = v;
        }
      }
    }
    if (localStorage.getItem(SECRET_STORAGE_KEY) === 'true') {
      secretUnlocked = true;
    }
    const rawAch = localStorage.getItem(ACHIEVEMENTS_STORAGE_KEY);
    if (rawAch) {
      const parsedAch = JSON.parse(rawAch) as string[];
      if (Array.isArray(parsedAch)) {
        parsedAch.forEach((id) => unlockedAchievements.add(id));
      }
    }
  } catch {
    // Ignore storage errors
  }
  return { stars, bestTimes, completed, secretUnlocked, unlockedAchievements };
}

function saveSecretUnlocked() {
  try {
    localStorage.setItem(SECRET_STORAGE_KEY, 'true');
  } catch {
    // Ignore storage errors
  }
}

function saveAchievements(set: Set<string>) {
  try {
    localStorage.setItem(ACHIEVEMENTS_STORAGE_KEY, JSON.stringify(Array.from(set)));
  } catch {
    // Ignore storage errors
  }
}

export function unlockAchievement(world: GameWorld, id: string, sound: SoundController | null): boolean {
  if (world.unlockedAchievements.has(id)) return false;
  world.unlockedAchievements.add(id);
  saveAchievements(world.unlockedAchievements);
  world.recentAchievementId = id;
  world.achievementPopupTimer = 4.2;
  world.achievementPopupKey += 1;
  sound?.playAchievement();
  return true;
}

function saveStars(stars: Record<number, number>) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stars));
  } catch {
    // Ignore storage errors
  }
}

function saveBestTimes(bestTimes: Record<number, number>) {
  try {
    localStorage.setItem(BEST_TIME_STORAGE_KEY, JSON.stringify(bestTimes));
  } catch {
    // Ignore storage errors
  }
}

export function createInitialWorld(): GameWorld {
  const { stars, bestTimes, completed, secretUnlocked, unlockedAchievements } = loadSavedProgress();
  const world: GameWorld = {
    phase: 'start',
    levelIndex: 0,
    cols: 19,
    rows: 13,
    grid: [],
    player: {
      x: 1.5,
      y: 1.5,
      radius: 0.3,
      speed: 4.8,
      angle: 0,
      hearts: 3,
      maxHearts: 3,
      invulnTimer: 0,
      dashTimer: 0,
      dashCooldown: 0,
      dashMaxCooldown: 2.0,
      dashDirX: 0,
      dashDirY: 0,
      slowTimer: 0,
      walkPhase: 0,
    },
    dragons: [],
    projectiles: [],
    pickups: [],
    pickupBursts: [],
    slidingBlocks: [],
    particles: [],
    dashTrails: [],
    hoveredTarget: null,
    screenShake: 0,
    hitstopTimer: 0,
    globalTime: 0,
    levelTime: 0,
    pushCount: 0,
    pickupSpawnTimer: 8,
    freezeTimer: 0,
    speedBoostTimer: 0,
    earnedStars: 0,
    isNewBestTime: false,
    levelStars: stars,
    bestTimes,
    completedLevels: completed,
    secretUnlocked,
    unlockedAchievements,
    recentAchievementId: null,
    achievementPopupTimer: 0,
    achievementPopupKey: 0,
    toast: null,
    toastTimer: 0,
    toastKey: 0,
    nextEntityId: 1,
    gridVersion: 0,
  };
  loadLevelIntoWorld(world, 0);
  return world;
}

export function isInside(world: GameWorld, tx: number, ty: number): boolean {
  return tx >= 0 && tx < world.cols && ty >= 0 && ty < world.rows;
}

export function isSolidTile(world: GameWorld, tx: number, ty: number): boolean {
  if (!isInside(world, tx, ty)) return true;
  return world.grid[ty][tx] !== TILE_FLOOR;
}

export function spawnParticles(
  world: GameWorld,
  x: number,
  y: number,
  color: string,
  count: number,
  speed = 2.2,
  z = 0.45
) {
  for (let i = 0; i < count; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = (0.35 + Math.random() * 0.65) * speed;
    const life = 0.28 + Math.random() * 0.35;
    world.particles.push({
      x,
      y,
      z: z + Math.random() * 0.25,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      vz: 1.4 + Math.random() * 2.2,
      color,
      size: 0.07 + Math.random() * 0.08,
      life,
      maxLife: life,
    });
  }
}

export function showToast(world: GameWorld, message: string) {
  world.toast = message;
  world.toastTimer = 2.2;
  world.toastKey += 1;
}

export function loadLevelIntoWorld(world: GameWorld, index: number) {
  const safeIndex = Math.max(0, Math.min(LEVELS.length - 1, index));
  const lvl = LEVELS[safeIndex];
  world.levelIndex = safeIndex;
  world.cols = lvl.cols;
  world.rows = lvl.rows;
  world.grid = [];
  world.dragons = [];
  world.projectiles = [];
  world.pickups = [];
  world.pickupBursts = [];
  world.slidingBlocks = [];
  world.particles = [];
  world.dashTrails = [];
  world.hoveredTarget = null;
  world.screenShake = 0;
  world.hitstopTimer = 0;
  world.levelTime = 0;
  world.pushCount = 0;
  world.pickupSpawnTimer = 8;
  world.freezeTimer = 0;
  world.speedBoostTimer = 0;
  world.earnedStars = 0;
  world.isNewBestTime = false;

  let playerSpawn = { tx: 1, ty: 1 };

  for (let y = 0; y < lvl.rows; y++) {
    const rowArr: TileType[] = [];
    const line = lvl.map[y];
    for (let x = 0; x < lvl.cols; x++) {
      const ch = line[x] || '#';
      if (ch === '#') {
        rowArr.push(TILE_WALL);
      } else if (ch === 'B') {
        rowArr.push(TILE_BLOCK);
      } else {
        rowArr.push(TILE_FLOOR);
        if (ch === 'P') {
          playerSpawn = { tx: x, ty: y };
        } else if (DRAGON_CONFIGS[ch]) {
          const cfg = DRAGON_CONFIGS[ch];
          world.dragons.push({
            id: world.nextEntityId++,
            type: cfg.type,
            bodyColor: cfg.body,
            wingColor: cfg.wing,
            eyeColor: cfg.eye,
            auraColor: cfg.aura,
            chaseChance: cfg.chaseChance,
            attackType: cfg.attackType,
            attackCooldown: 2.5 + Math.random() * 2.5,
            chargeTimer: 0,
            isElder: Boolean(cfg.isElder),
            tx: x,
            ty: y,
            x: x + 0.5,
            y: y + 0.5,
            targetTx: x,
            targetTy: y,
            moving: false,
            moveProgress: 0,
            speed: cfg.speed,
            angle: Math.random() * Math.PI * 2,
            wingPhase: Math.random() * Math.PI * 2,
            trapped: false,
            trappedAnim: 0,
            reachableSet: new Set<string>(),
            reachableCount: 0,
            lastDirX: 0,
            lastDirY: 0,
            pauseTimer: 0.3,
          });
        }
      }
    }
    world.grid.push(rowArr);
  }

  world.player = {
    x: playerSpawn.tx + 0.5,
    y: playerSpawn.ty + 0.5,
    radius: 0.3,
    speed: 4.8,
    angle: 0,
    hearts: 3,
    maxHearts: 3,
    invulnTimer: 0,
    dashTimer: 0,
    dashCooldown: 0,
    dashMaxCooldown: 2.0,
    dashDirX: 0,
    dashDirY: 0,
    slowTimer: 0,
    walkPhase: 0,
  };

  world.gridVersion += 1;
  spawnRandomPickup(world);
  computeAllDragonsBFS(world, null);
}

function spawnRandomPickup(world: GameWorld) {
  if (world.pickups.length >= 2) return;
  const candidates: Array<{ tx: number; ty: number }> = [];
  for (let y = 1; y < world.rows - 1; y++) {
    for (let x = 1; x < world.cols - 1; x++) {
      if (world.grid[y][x] !== TILE_FLOOR) continue;
      const distP = Math.hypot(world.player.x - (x + 0.5), world.player.y - (y + 0.5));
      if (distP < 3.0) continue;
      if (world.pickups.some((p) => p.tx === x && p.ty === y)) continue;
      let nearDragon = false;
      for (const d of world.dragons) {
        if (Math.hypot(d.x - (x + 0.5), d.y - (y + 0.5)) < 1.5) {
          nearDragon = true;
          break;
        }
      }
      if (!nearDragon) candidates.push({ tx: x, ty: y });
    }
  }
  if (candidates.length === 0) return;
  const spot = candidates[Math.floor(Math.random() * candidates.length)];
  const pool: PickupKind[] = ['freeze', 'speed'];
  if (world.player.hearts < world.player.maxHearts) pool.push('heart');
  const kind = pool[Math.floor(Math.random() * pool.length)];
  world.pickups.push({
    id: world.nextEntityId++,
    tx: spot.tx,
    ty: spot.ty,
    x: spot.tx + 0.5,
    y: spot.ty + 0.5,
    kind,
    bobPhase: Math.random() * Math.PI * 2,
  });
}

function computeBFS(world: GameWorld, startTx: number, startTy: number): Set<string> {
  const visited = new Set<string>();
  const key = (x: number, y: number) => `${x},${y}`;
  const queue: Array<[number, number]> = [[startTx, startTy]];
  visited.add(key(startTx, startTy));
  const dirs: Array<[number, number]> = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  while (queue.length > 0) {
    const [cx, cy] = queue.shift()!;
    for (const [dx, dy] of dirs) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (isInside(world, nx, ny) && world.grid[ny][nx] === TILE_FLOOR) {
        const k = key(nx, ny);
        if (!visited.has(k)) {
          visited.add(k);
          queue.push([nx, ny]);
        }
      }
    }
  }
  return visited;
}

export function computeAllDragonsBFS(world: GameWorld, sound: SoundController | null) {
  let trappedCount = 0;
  let newlyTrapped = false;

  for (const d of world.dragons) {
    const dtx = Math.floor(d.x);
    const dty = Math.floor(d.y);
    d.reachableSet = computeBFS(world, dtx, dty);
    d.reachableCount = d.reachableSet.size;

    if (!d.trapped && d.reachableCount <= 1) {
      d.trapped = true;
      d.moving = false;
      d.x = dtx + 0.5;
      d.y = dty + 0.5;
      d.tx = dtx;
      d.ty = dty;
      newlyTrapped = true;
      spawnParticles(world, d.x, d.y, d.type === 'crimson' ? '#fb7185' : '#34d399', 26, 3.4, 0.7);
      spawnParticles(world, d.x, d.y, '#fcd34d', 18, 2.5, 0.8);
    }

    if (d.trapped) trappedCount++;
  }

  if (newlyTrapped) {
    sound?.playTrap();
    world.screenShake = Math.max(world.screenShake, 0.28);
    world.hitstopTimer = Math.max(world.hitstopTimer, 0.065);
    unlockAchievement(world, 'first_seal', sound);
    if (world.freezeTimer > 0) {
      unlockAchievement(world, 'chrono_master', sound);
    }
    showToast(world, trappedCount === world.dragons.length ? 'All Dragons Sealed!' : 'Dragon Trapped!');
  }

  if (world.phase === 'playing' && world.dragons.length > 0 && trappedCount === world.dragons.length) {
    world.completedLevels.add(world.levelIndex);
    const lvl = LEVELS[world.levelIndex];
    const par = lvl.parTime;
    let earnedStars = 1;
    if (world.levelTime <= par && world.player.hearts >= 2) earnedStars = 3;
    else if (world.levelTime <= par * 1.55 || world.player.hearts >= 2) earnedStars = 2;

    world.earnedStars = earnedStars;
    if (!world.levelStars[world.levelIndex] || earnedStars > world.levelStars[world.levelIndex]) {
      world.levelStars[world.levelIndex] = earnedStars;
      saveStars(world.levelStars);
    }

    const prevBest = world.bestTimes[world.levelIndex];
    if (prevBest === undefined || world.levelTime < prevBest) {
      world.bestTimes[world.levelIndex] = world.levelTime;
      world.isNewBestTime = true;
      saveBestTimes(world.bestTimes);
    } else {
      world.isNewBestTime = false;
    }

    // Secret Chamber Unlock: Trap the Level 1 Dragon in 15 seconds or under!
    if (world.levelIndex === 0 && world.levelTime <= 15.0) {
      if (!world.secretUnlocked) {
        world.secretUnlocked = true;
        saveSecretUnlocked();
        showToast(world, '✨ SECRET CHAMBER UNLOCKED: The Grand Courtyard (2×)!');
      }
      unlockAchievement(world, 'quick_draw', sound);
    }

    // Steam-Style Achievements Evaluation
    if (world.player.hearts === world.player.maxHearts) {
      unlockAchievement(world, 'untouchable', sound);
    }
    if (world.levelTime <= par * 0.5) {
      unlockAchievement(world, 'speedrunner', sound);
    }
    if (lvl.isSecret) {
      unlockAchievement(world, 'vault_conqueror', sound);
    }

    const coreCompleted = [0, 1, 2, 3, 4].every((idx) => world.completedLevels.has(idx));
    if (coreCompleted) {
      unlockAchievement(world, 'grand_trapper', sound);
    }
    const coreAllThreeStars = [0, 1, 2, 3, 4].every((idx) => (world.levelStars[idx] || 0) >= 3);
    if (coreAllThreeStars) {
      unlockAchievement(world, 'perfectionist', sound);
    }

    sound?.playWin();
    const isFinalCore = world.levelIndex === 4;
    world.phase = isFinalCore || lvl.isSecret ? 'victory' : 'level_complete';
  }
}

function isTileOccupiedByDragon(world: GameWorld, tx: number, ty: number): boolean {
  for (const d of world.dragons) {
    if (Math.floor(d.x) === tx && Math.floor(d.y) === ty) return true;
    if (d.moving && d.targetTx === tx && d.targetTy === ty) return true;
  }
  return false;
}

export function canPushChain(world: GameWorld, startTx: number, startTy: number, dirX: number, dirY: number): number {
  if (!isInside(world, startTx, startTy) || world.grid[startTy][startTx] !== TILE_BLOCK) return 0;
  let count = 0;
  let cx = startTx;
  let cy = startTy;
  while (count < 3 && isInside(world, cx, cy) && world.grid[cy][cx] === TILE_BLOCK) {
    count++;
    cx += dirX;
    cy += dirY;
  }
  if (count > 0 && isInside(world, cx, cy) && world.grid[cy][cx] === TILE_FLOOR && !isTileOccupiedByDragon(world, cx, cy)) {
    return count;
  }
  return 0;
}

export function pushBlockChain(
  world: GameWorld,
  startTx: number,
  startTy: number,
  dirX: number,
  dirY: number,
  sound: SoundController
): boolean {
  const count = canPushChain(world, startTx, startTy, dirX, dirY);
  if (count === 0) return false;

  for (let i = count - 1; i >= 0; i--) {
    const fx = startTx + dirX * i;
    const fy = startTy + dirY * i;
    const tx = fx + dirX;
    const ty = fy + dirY;
    world.grid[ty][tx] = TILE_BLOCK;
    world.grid[fy][fx] = TILE_FLOOR;
    world.slidingBlocks.push({
      fromX: fx,
      fromY: fy,
      toX: tx,
      toY: ty,
      progress: 0,
      duration: 0.11,
    });
  }

  world.gridVersion += 1;
  sound.playPush(count);
  world.pushCount += 1;
  if (count >= 2) {
    world.screenShake = Math.max(world.screenShake, 0.1 + count * 0.04);
  }
  if (count === 3) {
    world.hitstopTimer = Math.max(world.hitstopTimer, 0.035);
    unlockAchievement(world, 'triple_threat', sound);
    showToast(world, 'Triple Chain Push!');
  }
  spawnParticles(world, startTx + 0.5 + dirX * 0.4, startTy + 0.5 + dirY * 0.4, '#cbd5e1', 7 + count * 3, 1.8, 0.35);
  computeAllDragonsBFS(world, sound);
  return true;
}

export function pullBlock(
  world: GameWorld,
  blockTx: number,
  blockTy: number,
  dirX: number,
  dirY: number,
  sound: SoundController
): boolean {
  const ptx = Math.floor(world.player.x);
  const pty = Math.floor(world.player.y);
  const backX = ptx - dirX;
  const backY = pty - dirY;

  if (!isInside(world, blockTx, blockTy) || world.grid[blockTy][blockTx] !== TILE_BLOCK) return false;
  if (!isInside(world, backX, backY) || world.grid[backY][backX] !== TILE_FLOOR) return false;
  if (isTileOccupiedByDragon(world, backX, backY)) return false;

  world.grid[pty][ptx] = TILE_BLOCK;
  world.grid[blockTy][blockTx] = TILE_FLOOR;
  world.slidingBlocks.push({
    fromX: blockTx,
    fromY: blockTy,
    toX: ptx,
    toY: pty,
    progress: 0,
    duration: 0.12,
  });

  world.player.x = backX + 0.5;
  world.player.y = backY + 0.5;
  resolvePlayerCollisions(world);

  world.gridVersion += 1;
  sound.playPull();
  world.pushCount += 1;
  spawnParticles(world, ptx + 0.5, pty + 0.5, '#94a3b8', 8, 1.5, 0.35);
  computeAllDragonsBFS(world, sound);
  return true;
}

export function triggerDash(world: GameWorld, input: InputState, sound: SoundController) {
  if (world.phase !== 'playing' || world.player.dashCooldown > 0) return;

  let dx = (input.d ? 1 : 0) - (input.a ? 1 : 0) + input.joyX;
  let dy = (input.s ? 1 : 0) - (input.w ? 1 : 0) + input.joyY;
  if (Math.hypot(dx, dy) < 0.15) {
    dx = Math.cos(world.player.angle);
    dy = Math.sin(world.player.angle);
  }
  const mag = Math.hypot(dx, dy) || 1;
  dx /= mag;
  dy /= mag;

  const ptx = Math.floor(world.player.x);
  const pty = Math.floor(world.player.y);
  const cardX = Math.abs(dx) >= Math.abs(dy) ? Math.sign(dx) : 0;
  const cardY = Math.abs(dy) > Math.abs(dx) ? Math.sign(dy) : 0;
  const adjX = ptx + cardX;
  const adjY = pty + cardY;
  if (isInside(world, adjX, adjY) && world.grid[adjY][adjX] === TILE_BLOCK) {
    pushBlockChain(world, adjX, adjY, cardX, cardY, sound);
  }

  world.player.dashDirX = dx;
  world.player.dashDirY = dy;
  world.player.dashTimer = 0.16;
  world.player.invulnTimer = Math.max(world.player.invulnTimer, 0.24);
  world.player.dashCooldown = world.player.dashMaxCooldown;
  world.screenShake = Math.max(world.screenShake, 0.1);
  sound.playDash();
  spawnParticles(world, world.player.x, world.player.y, '#38bdf8', 12, 2.3, 0.4);
}

export function triggerPrimaryAction(world: GameWorld, sound: SoundController): boolean {
  if (world.phase !== 'playing' || !world.hoveredTarget) return false;
  const { tx, ty, dirX, dirY } = world.hoveredTarget;
  return pushBlockChain(world, tx, ty, dirX, dirY, sound);
}

export function triggerSecondaryAction(world: GameWorld, sound: SoundController): boolean {
  if (world.phase !== 'playing' || !world.hoveredTarget) return false;
  const { tx, ty, dirX, dirY } = world.hoveredTarget;
  return pullBlock(world, tx, ty, dirX, dirY, sound);
}

function resolvePlayerCollisions(world: GameWorld) {
  const { player } = world;
  const r = player.radius;
  for (let iter = 0; iter < 3; iter++) {
    const minTx = Math.floor(player.x - r) - 1;
    const maxTx = Math.floor(player.x + r) + 1;
    const minTy = Math.floor(player.y - r) - 1;
    const maxTy = Math.floor(player.y + r) + 1;

    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        if (!isSolidTile(world, tx, ty)) continue;
        const closestX = Math.max(tx, Math.min(player.x, tx + 1));
        const closestY = Math.max(ty, Math.min(player.y, ty + 1));
        const dx = player.x - closestX;
        const dy = player.y - closestY;
        const distSq = dx * dx + dy * dy;

        if (distSq < r * r) {
          if (distSq > 1e-8) {
            const dist = Math.sqrt(distSq);
            const overlap = r - dist;
            player.x += (dx / dist) * overlap;
            player.y += (dy / dist) * overlap;
          } else {
            const leftPen = player.x - tx;
            const rightPen = tx + 1 - player.x;
            const topPen = player.y - ty;
            const bottomPen = ty + 1 - player.y;
            const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);
            if (minPen === leftPen) player.x = tx - r;
            else if (minPen === rightPen) player.x = tx + 1 + r;
            else if (minPen === topPen) player.y = ty - r;
            else player.y = ty + 1 + r;
          }
        }
      }
    }
  }
}

function applyCornerAssist(world: GameWorld, ix: number, iy: number, dt: number) {
  const { player } = world;
  const nudgeSpeed = player.speed * 0.9;
  const ptx = Math.floor(player.x);
  const pty = Math.floor(player.y);
  const fx = player.x - ptx;
  const fy = player.y - pty;

  if (ix !== 0 && iy === 0) {
    const aheadX = ptx + Math.sign(ix);
    if (!isSolidTile(world, aheadX, pty)) {
      if (fy < 0.5 && isSolidTile(world, aheadX, pty - 1)) {
        player.y = Math.min(pty + 0.5, player.y + nudgeSpeed * dt);
      } else if (fy > 0.5 && isSolidTile(world, aheadX, pty + 1)) {
        player.y = Math.max(pty + 0.5, player.y - nudgeSpeed * dt);
      }
    } else {
      if (fy < 0.36 && !isSolidTile(world, aheadX, pty - 1) && !isSolidTile(world, ptx, pty - 1)) {
        player.y -= nudgeSpeed * dt;
      } else if (fy > 0.64 && !isSolidTile(world, aheadX, pty + 1) && !isSolidTile(world, ptx, pty + 1)) {
        player.y += nudgeSpeed * dt;
      }
    }
  } else if (iy !== 0 && ix === 0) {
    const aheadY = pty + Math.sign(iy);
    if (!isSolidTile(world, ptx, aheadY)) {
      if (fx < 0.5 && isSolidTile(world, ptx - 1, aheadY)) {
        player.x = Math.min(ptx + 0.5, player.x + nudgeSpeed * dt);
      } else if (fx > 0.5 && isSolidTile(world, ptx + 1, aheadY)) {
        player.x = Math.max(ptx + 0.5, player.x - nudgeSpeed * dt);
      }
    } else {
      if (fx < 0.36 && !isSolidTile(world, ptx - 1, aheadY) && !isSolidTile(world, ptx - 1, pty)) {
        player.x -= nudgeSpeed * dt;
      } else if (fx > 0.64 && !isSolidTile(world, ptx + 1, aheadY) && !isSolidTile(world, ptx + 1, pty)) {
        player.x += nudgeSpeed * dt;
      }
    }
  }
}

function computeHoveredBlock(world: GameWorld, input: InputState) {
  world.hoveredTarget = null;
  const ptx = Math.floor(world.player.x);
  const pty = Math.floor(world.player.y);

  if (input.pointerActive) {
    const mtx = Math.floor(input.pointerWorldX);
    const mty = Math.floor(input.pointerWorldY);
    const dx = mtx - ptx;
    const dy = mty - pty;
    if (Math.abs(dx) + Math.abs(dy) === 1 && isInside(world, mtx, mty) && world.grid[mty][mtx] === TILE_BLOCK) {
      const chainCount = canPushChain(world, mtx, mty, dx, dy);
      world.hoveredTarget = {
        tx: mtx,
        ty: mty,
        dirX: dx,
        dirY: dy,
        canPush: chainCount > 0,
        canPull:
          isInside(world, ptx - dx, pty - dy) &&
          world.grid[pty - dy][ptx - dx] === TILE_FLOOR &&
          !isTileOccupiedByDragon(world, ptx - dx, pty - dy),
        chainCount,
      };
      return;
    }
  }

  const aimDx = Math.cos(world.player.angle);
  const aimDy = Math.sin(world.player.angle);
  const dirX = Math.abs(aimDx) >= Math.abs(aimDy) ? (aimDx >= 0 ? 1 : -1) : 0;
  const dirY = Math.abs(aimDy) > Math.abs(aimDx) ? (aimDy >= 0 ? 1 : -1) : 0;
  const adjX = ptx + dirX;
  const adjY = pty + dirY;

  if (isInside(world, adjX, adjY) && world.grid[adjY][adjX] === TILE_BLOCK) {
    const chainCount = canPushChain(world, adjX, adjY, dirX, dirY);
    world.hoveredTarget = {
      tx: adjX,
      ty: adjY,
      dirX,
      dirY,
      canPush: chainCount > 0,
      canPull:
        isInside(world, ptx - dirX, pty - dirY) &&
        world.grid[pty - dirY][ptx - dirX] === TILE_FLOOR &&
        !isTileOccupiedByDragon(world, ptx - dirX, pty - dirY),
      chainCount,
    };
  }
}

function damagePlayer(world: GameWorld, sourceX: number, sourceY: number, sound: SoundController) {
  world.player.hearts = Math.max(0, world.player.hearts - 1);
  world.player.invulnTimer = 1.25;
  world.screenShake = Math.max(world.screenShake, 0.34);
  world.hitstopTimer = Math.max(world.hitstopTimer, 0.06);
  sound.playHit();
  spawnParticles(world, world.player.x, world.player.y, '#f43f5e', 22, 3.0, 0.55);

  const ang = Math.atan2(world.player.y - sourceY, world.player.x - sourceX);
  world.player.x += Math.cos(ang) * 0.45;
  world.player.y += Math.sin(ang) * 0.45;
  resolvePlayerCollisions(world);

  if (world.player.hearts <= 0) {
    world.phase = 'defeated';
  }
}

interface LevelTrackingProfile {
  chaseRange: number;
  chaseScale: number;
  deadEndAvoidChance: number;
  breakoutChance: number;
  breakoutAreaThreshold: number;
}

const LEVEL_TRACKING_PROFILES: LevelTrackingProfile[] = [
  // Level 1: Welcoming & easy (great for learning & 15s secret unlock)
  { chaseRange: 3.8, chaseScale: 0.45, deadEndAvoidChance: 0.0, breakoutChance: 0.0, breakoutAreaThreshold: 0 },
  // Level 2: Mild ramp
  { chaseRange: 4.5, chaseScale: 0.65, deadEndAvoidChance: 0.35, breakoutChance: 0.15, breakoutAreaThreshold: 8 },
  // Level 3: Medium tactical pursuit
  { chaseRange: 5.2, chaseScale: 0.78, deadEndAvoidChance: 0.55, breakoutChance: 0.30, breakoutAreaThreshold: 10 },
  // Level 4: Smart frost sanctum hunt
  { chaseRange: 5.8, chaseScale: 0.88, deadEndAvoidChance: 0.70, breakoutChance: 0.45, breakoutAreaThreshold: 12 },
  // Level 5: Citadel apex boss tracking
  { chaseRange: 6.5, chaseScale: 1.0, deadEndAvoidChance: 0.85, breakoutChance: 0.60, breakoutAreaThreshold: 14 },
  // Secret Level 6: 2x Grand Courtyard balanced mega hunt
  { chaseRange: 5.0, chaseScale: 0.65, deadEndAvoidChance: 0.45, breakoutChance: 0.35, breakoutAreaThreshold: 10 },
];

function countOpenNeighbors(world: GameWorld, tx: number, ty: number): number {
  let open = 0;
  if (isInside(world, tx + 1, ty) && world.grid[ty][tx + 1] === TILE_FLOOR) open++;
  if (isInside(world, tx - 1, ty) && world.grid[ty][tx - 1] === TILE_FLOOR) open++;
  if (isInside(world, tx, ty + 1) && world.grid[ty + 1][tx] === TILE_FLOOR) open++;
  if (isInside(world, tx, ty - 1) && world.grid[ty - 1][tx] === TILE_FLOOR) open++;
  return open;
}

function hasLineOfSight(world: GameWorld, x0: number, y0: number, x1: number, y1: number): boolean {
  const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 3);
  if (steps <= 1) return true;
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const sx = Math.floor(x0 + (x1 - x0) * t);
    const sy = Math.floor(y0 + (y1 - y0) * t);
    if (isSolidTile(world, sx, sy)) return false;
  }
  return true;
}

function findBFSShortestStep(
  world: GameWorld,
  startTx: number,
  startTy: number,
  goalTx: number,
  goalTy: number,
  occupiedKeys: Set<string>
): [number, number, number, number] | null {
  if (startTx === goalTx && startTy === goalTy) return null;
  const dirs: Array<[number, number]> = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  const visited = new Set<string>([`${startTx},${startTy}`]);
  const queue: Array<{ tx: number; ty: number; firstStep: [number, number, number, number] }> = [];

  for (const [dx, dy] of dirs) {
    const nx = startTx + dx;
    const ny = startTy + dy;
    const k = `${nx},${ny}`;
    if (isInside(world, nx, ny) && world.grid[ny][nx] === TILE_FLOOR && !occupiedKeys.has(k)) {
      const step: [number, number, number, number] = [dx, dy, nx, ny];
      if (nx === goalTx && ny === goalTy) return step;
      visited.add(k);
      queue.push({ tx: nx, ty: ny, firstStep: step });
    }
  }

  let head = 0;
  while (head < queue.length) {
    const curr = queue[head++];
    for (const [dx, dy] of dirs) {
      const nx = curr.tx + dx;
      const ny = curr.ty + dy;
      const k = `${nx},${ny}`;
      if (!visited.has(k) && isInside(world, nx, ny) && world.grid[ny][nx] === TILE_FLOOR) {
        if (nx === goalTx && ny === goalTy) return curr.firstStep;
        visited.add(k);
        queue.push({ tx: nx, ty: ny, firstStep: curr.firstStep });
      }
    }
  }
  return null;
}

function updateDragons(world: GameWorld, dt: number, sound: SoundController) {
  const dirs: Array<[number, number]> = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  const isFrozen = world.freezeTimer > 0;
  const profile = LEVEL_TRACKING_PROFILES[world.levelIndex] ?? LEVEL_TRACKING_PROFILES[0];
  const playerTx = Math.floor(world.player.x);
  const playerTy = Math.floor(world.player.y);

  for (const d of world.dragons) {
    d.wingPhase += dt * (d.trapped ? 1.0 : isFrozen ? 0.45 : 8.5);
    if (d.trapped) {
      d.trappedAnim = Math.min(1, d.trappedAnim + dt * 2.5);
      d.chargeTimer = 0;
      continue;
    }
    if (isFrozen) {
      d.chargeTimer = 0;
      // Emit subtle rising cold frost mist puffs while frozen
      if (Math.random() < dt * 7.5) {
        spawnParticles(
          world,
          d.x + (Math.random() - 0.5) * 0.55,
          d.y + (Math.random() - 0.5) * 0.55,
          Math.random() < 0.5 ? '#bae6fd' : '#e0f2fe',
          1,
          0.55,
          0.35 + Math.random() * 0.4
        );
      }
      continue;
    }

    if (d.attackType) {
      const distP = Math.hypot(world.player.x - d.x, world.player.y - d.y);
      if (d.chargeTimer > 0) {
        d.chargeTimer -= dt;
        d.angle = Math.atan2(world.player.y - d.y, world.player.x - d.x);
        if (d.chargeTimer <= 0) {
          const ang = Math.atan2(world.player.y - d.y, world.player.x - d.x);
          const spd = d.attackType === 'arcane' ? 6.0 : d.attackType === 'fire' ? 5.0 : 4.6;
          world.projectiles.push({
            id: world.nextEntityId++,
            x: d.x + Math.cos(ang) * 0.38,
            y: d.y + Math.sin(ang) * 0.38,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            type: d.attackType,
            radius: 0.17,
            life: 2.6,
          });
          sound.playFireball(d.attackType);
          d.attackCooldown = d.attackType === 'arcane' ? 3.4 : 4.4 + Math.random() * 1.5;
        }
        continue;
      } else {
        d.attackCooldown -= dt;
        if (
          d.attackCooldown <= 0 &&
          distP < 6.2 &&
          distP > 1.4 &&
          !d.moving &&
          hasLineOfSight(world, d.x, d.y, world.player.x, world.player.y)
        ) {
          d.chargeTimer = 0.65;
          continue;
        }
      }
    }

    if (d.moving) {
      d.moveProgress += dt * d.speed;
      if (d.moveProgress >= 1) {
        d.tx = d.targetTx;
        d.ty = d.targetTy;
        d.x = d.tx + 0.5;
        d.y = d.ty + 0.5;
        d.moving = false;
        d.moveProgress = 0;
      } else {
        const startX = d.tx + 0.5;
        const startY = d.ty + 0.5;
        const endX = d.targetTx + 0.5;
        const endY = d.targetTy + 0.5;
        d.x = startX + (endX - startX) * d.moveProgress;
        d.y = startY + (endY - startY) * d.moveProgress;
      }
    } else {
      if (d.pauseTimer > 0) {
        d.pauseTimer -= dt;
        continue;
      }

      const occupiedKeys = new Set<string>();
      for (const other of world.dragons) {
        if (other !== d && !other.trapped) {
          occupiedKeys.add(`${other.tx},${other.ty}`);
          if (other.moving) occupiedKeys.add(`${other.targetTx},${other.targetTy}`);
        }
      }

      const valid: Array<[number, number, number, number]> = [];
      for (const [dx, dy] of dirs) {
        const nx = d.tx + dx;
        const ny = d.ty + dy;
        if (isInside(world, nx, ny) && world.grid[ny][nx] === TILE_FLOOR && !occupiedKeys.has(`${nx},${ny}`)) {
          valid.push([dx, dy, nx, ny]);
        }
      }

      if (valid.length === 0) {
        computeAllDragonsBFS(world, sound);
        continue;
      }

      // Scaled Dead-End Awareness (0% on Level 1 -> 85% on Level 5)
      const avoidDeadEnds = Math.random() < profile.deadEndAvoidChance;
      const safeMoves = avoidDeadEnds
        ? valid.filter((opt) => countOpenNeighbors(world, opt[2], opt[3]) > 1)
        : valid;
      const candidates = safeMoves.length > 0 ? safeMoves : valid;

      const distToPlayer = Math.hypot(world.player.x - d.x, world.player.y - d.y);
      const effectiveChaseChance = Math.min(0.92, d.chaseChance * profile.chaseScale);
      let chosen: [number, number, number, number] | null = null;

      // 1. Scaled Cornered Breakout Instinct
      if (
        profile.breakoutChance > 0 &&
        d.reachableCount > 1 &&
        d.reachableCount <= profile.breakoutAreaThreshold &&
        Math.random() < profile.breakoutChance
      ) {
        let bestScore = -Infinity;
        for (const opt of candidates) {
          const deg = countOpenNeighbors(world, opt[2], opt[3]);
          const distP = Math.hypot(opt[2] + 0.5 - world.player.x, opt[3] + 0.5 - world.player.y);
          const score = deg * 2.2 + Math.min(distP, 4.5) * 0.55 + Math.random() * 0.35;
          if (score > bestScore) {
            bestScore = score;
            chosen = opt;
          }
        }
      }

      // 2. Polished Scaled Pursuit (Direct on Level 1; BFS Shortest-Path on Levels 2+)
      if (!chosen && distToPlayer < profile.chaseRange && Math.random() < effectiveChaseChance) {
        if (world.levelIndex === 0) {
          let bestDist = Infinity;
          for (const opt of candidates) {
            const dist = Math.hypot(opt[2] + 0.5 - world.player.x, opt[3] + 0.5 - world.player.y);
            if (dist < bestDist) {
              bestDist = dist;
              chosen = opt;
            }
          }
        } else {
          const bfsStep = findBFSShortestStep(world, d.tx, d.ty, playerTx, playerTy, occupiedKeys);
          if (bfsStep && (!avoidDeadEnds || countOpenNeighbors(world, bfsStep[2], bfsStep[3]) > 1 || distToPlayer < 2.2)) {
            chosen = bfsStep;
          }
        }
      }

      // 3. Smooth Patrol (prefer continuing/turning over reversing)
      if (!chosen) {
        const nonReverse = candidates.filter((opt) => !(opt[0] === -d.lastDirX && opt[1] === -d.lastDirY));
        const pool = nonReverse.length > 0 ? nonReverse : candidates;
        chosen = pool[Math.floor(Math.random() * pool.length)];
      }

      d.lastDirX = chosen[0];
      d.lastDirY = chosen[1];
      d.targetTx = chosen[2];
      d.targetTy = chosen[3];
      d.angle = Math.atan2(chosen[1], chosen[0]);
      d.moving = true;
      d.moveProgress = 0;
    }

    if (world.player.invulnTimer <= 0) {
      const dist = Math.hypot(world.player.x - d.x, world.player.y - d.y);
      if (dist < world.player.radius + 0.34) {
        damagePlayer(world, d.x, d.y, sound);
      }
    }
  }
}

function updateProjectiles(world: GameWorld, dt: number, sound: SoundController) {
  for (let i = world.projectiles.length - 1; i >= 0; i--) {
    const pr = world.projectiles[i];
    pr.x += pr.vx * dt;
    pr.y += pr.vy * dt;
    pr.life -= dt;

    if (Math.random() < 0.45) {
      const pCol = pr.type === 'fire' ? '#fb923c' : pr.type === 'frost' ? '#7dd3fc' : '#c084fc';
      spawnParticles(world, pr.x, pr.y, pCol, 1, 0.8, 0.55);
    }

    const tx = Math.floor(pr.x);
    const ty = Math.floor(pr.y);
    if (pr.life <= 0 || isSolidTile(world, tx, ty)) {
      const hitCol = pr.type === 'fire' ? '#f97316' : pr.type === 'frost' ? '#38bdf8' : '#a855f7';
      spawnParticles(world, pr.x, pr.y, hitCol, 10, 2.2, 0.5);
      world.projectiles.splice(i, 1);
      continue;
    }

    const dist = Math.hypot(world.player.x - pr.x, world.player.y - pr.y);
    if (dist < world.player.radius + pr.radius) {
      if (pr.type === 'frost') {
        if (world.player.dashTimer <= 0) {
          world.player.slowTimer = 2.6;
          sound.playFreeze();
          spawnParticles(world, world.player.x, world.player.y, '#7dd3fc', 16, 2.4, 0.5);
          showToast(world, 'Chilled! Movement Slowed');
        }
      } else if (world.player.invulnTimer <= 0) {
        damagePlayer(world, pr.x, pr.y, sound);
      }
      world.projectiles.splice(i, 1);
    }
  }
}

function updatePickups(world: GameWorld, dt: number, sound: SoundController) {
  world.pickupSpawnTimer -= dt;
  if (world.pickupSpawnTimer <= 0) {
    spawnRandomPickup(world);
    world.pickupSpawnTimer = 13 + Math.random() * 5;
  }

  for (let i = world.pickups.length - 1; i >= 0; i--) {
    const pk = world.pickups[i];
    pk.bobPhase += dt * 4;
    if (world.grid[pk.ty][pk.tx] !== TILE_FLOOR) {
      world.pickups.splice(i, 1);
      continue;
    }
    const dist = Math.hypot(world.player.x - pk.x, world.player.y - pk.y);
    if (dist < world.player.radius + 0.38) {
      const burstColor = pk.kind === 'freeze' ? '#38bdf8' : pk.kind === 'speed' ? '#facc15' : '#f43f5e';
      world.pickupBursts.push({
        id: world.nextEntityId++,
        x: pk.x,
        y: pk.y,
        kind: pk.kind,
        color: burstColor,
        progress: 0,
      });

      if (pk.kind === 'freeze') {
        world.freezeTimer = 4.5;
        sound.playFreeze();
        spawnParticles(world, pk.x, pk.y, '#38bdf8', 24, 3.0, 0.6);
        showToast(world, 'Chrono Crystal! Dragons Frozen');
      } else if (pk.kind === 'speed') {
        world.speedBoostTimer = 6.0;
        world.player.dashCooldown = 0;
        sound.playPickup();
        spawnParticles(world, pk.x, pk.y, '#facc15', 24, 3.0, 0.6);
        showToast(world, 'Haste Sigil! Speed & Dash Refreshed');
      } else if (pk.kind === 'heart') {
        world.player.hearts = Math.min(world.player.maxHearts, world.player.hearts + 1);
        sound.playPickup();
        spawnParticles(world, pk.x, pk.y, '#f43f5e', 24, 3.0, 0.6);
        showToast(world, 'Heart Elixir! +1 Health');
      }
      world.pickups.splice(i, 1);
    }
  }
}

export function stepWorld(world: GameWorld, input: InputState, rawDt: number, sound: SoundController) {
  const dt = Math.min(rawDt, 0.05);
  world.globalTime += dt;

  if (world.toastTimer > 0) {
    world.toastTimer -= dt;
    if (world.toastTimer <= 0) world.toast = null;
  }

  if (world.achievementPopupTimer > 0) {
    world.achievementPopupTimer -= dt;
    if (world.achievementPopupTimer <= 0) world.recentAchievementId = null;
  }

  if (world.screenShake > 0) {
    world.screenShake = Math.max(0, world.screenShake - dt);
  }

  // Hitstop freeze-frame for juicy impacts
  if (world.hitstopTimer > 0) {
    world.hitstopTimer = Math.max(0, world.hitstopTimer - dt);
    return;
  }

  // Particles
  for (let i = world.particles.length - 1; i >= 0; i--) {
    const p = world.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.z = Math.max(0.05, p.z + p.vz * dt);
    p.vz -= 7.5 * dt;
    p.vx *= 0.92;
    p.vy *= 0.92;
    p.life -= dt;
    if (p.life <= 0) world.particles.splice(i, 1);
  }

  // Dash trails
  for (let i = world.dashTrails.length - 1; i >= 0; i--) {
    world.dashTrails[i].life -= dt * 4.5;
    if (world.dashTrails[i].life <= 0) world.dashTrails.splice(i, 1);
  }

  // Sliding blocks
  for (let i = world.slidingBlocks.length - 1; i >= 0; i--) {
    const sb = world.slidingBlocks[i];
    sb.progress += dt / sb.duration;
    if (sb.progress >= 1) world.slidingBlocks.splice(i, 1);
  }

  // Pickup collection bursts
  for (let i = world.pickupBursts.length - 1; i >= 0; i--) {
    world.pickupBursts[i].progress += dt * 2.2;
    if (world.pickupBursts[i].progress >= 1) world.pickupBursts.splice(i, 1);
  }

  if (world.phase !== 'playing') return;

  world.levelTime += dt;
  const wasFrozen = world.freezeTimer > 0;
  if (world.freezeTimer > 0) world.freezeTimer = Math.max(0, world.freezeTimer - dt);
  if (wasFrozen && world.freezeTimer === 0) {
    // Ice shatter burst on thaw
    for (const d of world.dragons) {
      if (!d.trapped) {
        spawnParticles(world, d.x, d.y, '#7dd3fc', 14, 2.5, 0.55);
      }
    }
  }
  if (world.speedBoostTimer > 0) world.speedBoostTimer = Math.max(0, world.speedBoostTimer - dt);
  if (world.player.slowTimer > 0) world.player.slowTimer = Math.max(0, world.player.slowTimer - dt);
  if (world.player.invulnTimer > 0) world.player.invulnTimer = Math.max(0, world.player.invulnTimer - dt);
  if (world.player.dashCooldown > 0) world.player.dashCooldown = Math.max(0, world.player.dashCooldown - dt);

  if (input.pointerActive) {
    world.player.angle = Math.atan2(input.pointerWorldY - world.player.y, input.pointerWorldX - world.player.x);
  }

  let vx = 0;
  let vy = 0;
  let ix = 0;
  let iy = 0;

  if (world.player.dashTimer > 0) {
    world.player.dashTimer -= dt;
    vx = world.player.dashDirX * world.player.speed * 2.85;
    vy = world.player.dashDirY * world.player.speed * 2.85;
    world.dashTrails.push({ x: world.player.x, y: world.player.y, angle: world.player.angle, life: 1.0 });
  } else {
    ix = (input.d ? 1 : 0) - (input.a ? 1 : 0) + input.joyX;
    iy = (input.s ? 1 : 0) - (input.w ? 1 : 0) + input.joyY;
    const mag = Math.hypot(ix, iy);
    if (mag > 0.1) {
      let moveSpd = world.player.speed;
      if (world.speedBoostTimer > 0) moveSpd *= 1.38;
      if (world.player.slowTimer > 0) moveSpd *= 0.6;
      const clampedMag = Math.min(1, mag);
      vx = (ix / mag) * moveSpd * clampedMag;
      vy = (iy / mag) * moveSpd * clampedMag;
      world.player.walkPhase += dt * 13 * clampedMag;
      if (!input.pointerActive) {
        world.player.angle = Math.atan2(vy, vx);
      }
    }
  }

  if (vx !== 0 || vy !== 0) {
    world.player.x += vx * dt;
    world.player.y += vy * dt;
    if (world.player.dashTimer <= 0 && Math.abs(input.joyX) < 0.1 && Math.abs(input.joyY) < 0.1) {
      applyCornerAssist(world, ix, iy, dt);
    }
    resolvePlayerCollisions(world);
  }

  computeHoveredBlock(world, input);
  updateDragons(world, dt, sound);
  updateProjectiles(world, dt, sound);
  updatePickups(world, dt, sound);
}

export function buildHudSnapshot(world: GameWorld): HudSnapshot {
  const lvl = LEVELS[world.levelIndex];
  let trappedCount = 0;
  let reachableArea = 0;
  for (const d of world.dragons) {
    if (d.trapped) trappedCount++;
    else reachableArea += d.reachableCount;
  }

  return {
    phase: world.phase,
    levelIndex: world.levelIndex,
    levelName: lvl.name,
    levelSubtitle: lvl.subtitle,
    hearts: world.player.hearts,
    maxHearts: world.player.maxHearts,
    trappedCount,
    totalDragons: world.dragons.length,
    reachableArea: trappedCount === world.dragons.length ? 0 : reachableArea,
    levelTime: world.levelTime,
    parTime: lvl.parTime,
    bestTime: world.bestTimes[world.levelIndex] ?? null,
    isNewBestTime: world.isNewBestTime,
    pushCount: world.pushCount,
    dashRatio: 1 - world.player.dashCooldown / world.player.dashMaxCooldown,
    dashCooldown: world.player.dashCooldown,
    freezeTimer: world.freezeTimer,
    speedBoostTimer: world.speedBoostTimer,
    slowTimer: world.player.slowTimer,
    earnedStars: world.earnedStars,
    levelStars: { ...world.levelStars },
    bestTimes: { ...world.bestTimes },
    completedLevels: Array.from(world.completedLevels),
    secretUnlocked: world.secretUnlocked,
    unlockedAchievements: Array.from(world.unlockedAchievements),
    recentAchievementId: world.recentAchievementId,
    achievementPopupKey: world.achievementPopupKey,
    toast: world.toast,
    toastKey: world.toastKey,
  };
}
