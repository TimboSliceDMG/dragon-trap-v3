import { GAME_CONFIG } from '../data/gameConfig';
import { DRAGON_CONFIGS, LEVELS } from '../data/levels';
import { SKILL_NODE_MAP, SKILL_TREE_NODES } from '../data/skills';
import type { SoundController } from '../hooks/useSoundEngine';
import {
  TILE_BLOCK,
  TILE_FLOOR,
  TILE_WALL,
  type EquippedGear,
  type GameWorld,
  type HudSnapshot,
  type InputState,
  type PickupKind,
  type SkillId,
  type TileType,
} from '../types/game';

const STORAGE_KEY = 'dragon_trap_stars_v2';
const LEGACY_STORAGE_KEY = 'dragon_trap_stars';
const BEST_TIME_STORAGE_KEY = 'dragon_trap_best_times_v2';
const SECRET_STORAGE_KEY = 'dragon_trap_secret_unlocked_v2';
const ACHIEVEMENTS_STORAGE_KEY = 'dragon_trap_achievements_v2';
const SKILLS_STORAGE_KEY = 'dragon_trap_skills_v2';
const EQUIPMENT_STORAGE_KEY = 'dragon_trap_equipment_v2';

function loadSavedProgress(): {
  stars: Record<number, number>;
  bestTimes: Record<number, number>;
  completed: Set<number>;
  secretUnlocked: boolean;
  unlockedAchievements: Set<string>;
  unlockedSkills: Set<SkillId>;
  equippedGear: EquippedGear;
} {
  const stars: Record<number, number> = {};
  const bestTimes: Record<number, number> = {};
  const completed = new Set<number>();
  let secretUnlocked = false;
  const unlockedAchievements = new Set<string>();
  const unlockedSkills = new Set<SkillId>();
  const equippedGear: EquippedGear = {};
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
    const rawSkills = localStorage.getItem(SKILLS_STORAGE_KEY);
    if (rawSkills) {
      const parsedSkills = JSON.parse(rawSkills) as string[];
      if (Array.isArray(parsedSkills)) {
        parsedSkills.forEach((id) => {
          if (id in SKILL_NODE_MAP) unlockedSkills.add(id as SkillId);
        });
      }
    }
    const rawGear = localStorage.getItem(EQUIPMENT_STORAGE_KEY);
    if (rawGear) {
      const parsedGear = JSON.parse(rawGear) as Record<string, string>;
      for (const [slot, id] of Object.entries(parsedGear)) {
        if (id in SKILL_NODE_MAP && unlockedSkills.has(id as SkillId)) {
          const def = SKILL_NODE_MAP[id as SkillId];
          if (def.slot === slot) {
            equippedGear[def.slot] = def.id;
          }
        }
      }
    }
  } catch {
    // Ignore storage errors
  }
  return { stars, bestTimes, completed, secretUnlocked, unlockedAchievements, unlockedSkills, equippedGear };
}

function saveSkills(set: Set<SkillId>) {
  try {
    localStorage.setItem(SKILLS_STORAGE_KEY, JSON.stringify(Array.from(set)));
  } catch {
    // Ignore storage errors
  }
}

function saveEquipment(gear: EquippedGear) {
  try {
    localStorage.setItem(EQUIPMENT_STORAGE_KEY, JSON.stringify(gear));
  } catch {
    // Ignore storage errors
  }
}

function getActiveGear(world: GameWorld): EquippedGear {
  return LEVELS[world.levelIndex]?.isSecret ? world.secretEquippedGear : world.equippedGear;
}

export function isSkillAvailable(world: GameWorld, skillId: SkillId): boolean {
  return Boolean(LEVELS[world.levelIndex]?.isSecret) || world.unlockedSkills.has(skillId);
}

export function isGearEquipped(world: GameWorld, skillId: SkillId): boolean {
  const def = SKILL_NODE_MAP[skillId];
  return Boolean(def && isSkillAvailable(world, skillId) && getActiveGear(world)[def.slot] === skillId);
}

export function getTotalSkillPoints(world: GameWorld): number {
  return Object.values(world.levelStars).reduce((sum, s) => sum + (typeof s === 'number' ? s : 0), 0);
}

export function getSpentSkillPoints(world: GameWorld): number {
  let spent = 0;
  for (const id of world.unlockedSkills) {
    spent += SKILL_NODE_MAP[id]?.cost ?? 0;
  }
  return spent;
}

export function getAvailableSkillPoints(world: GameWorld): number {
  return Math.max(0, getTotalSkillPoints(world) - getSpentSkillPoints(world));
}

export function syncPlayerEquipmentEffects(world: GameWorld) {
  const hasAmulet = isGearEquipped(world, 'tempest_amulet');
  const nextMaxDash = hasAmulet ? 2 : 1;
  const prevMaxDash = world.player.maxDashCharges;
  world.player.maxDashCharges = nextMaxDash;
  if (nextMaxDash > prevMaxDash && world.player.dashCharges === prevMaxDash) {
    world.player.dashCharges = nextMaxDash;
    world.player.dashCooldown = 0;
  } else {
    world.player.dashCharges = Math.min(world.player.dashCharges, nextMaxDash);
  }

  const hasChest = isGearEquipped(world, 'silver_chestplate');
  world.player.shieldActive = hasChest && !world.player.shieldUsedThisLevel;
}

export function unlockSkill(world: GameWorld, skillId: SkillId, sound: SoundController | null): boolean {
  const def = SKILL_NODE_MAP[skillId];
  if (!def || world.unlockedSkills.has(skillId)) return false;
  if (def.requires && !def.requires.every((req) => world.unlockedSkills.has(req))) return false;
  if (getAvailableSkillPoints(world) < def.cost) return false;

  world.unlockedSkills.add(skillId);
  if (!world.equippedGear[def.slot]) {
    world.equippedGear[def.slot] = skillId;
  }
  syncPlayerEquipmentEffects(world);
  saveSkills(world.unlockedSkills);
  saveEquipment(world.equippedGear);
  sound?.playUnlockSkill();
  showToast(world, `Unlocked & Equipped: ${def.name}`);
  unlockAchievement(world, 'relic_forged', sound);
  if (world.unlockedSkills.size >= SKILL_TREE_NODES.length) {
    unlockAchievement(world, 'silver_knight', sound);
  }
  return true;
}

export function toggleEquipSkill(world: GameWorld, skillId: SkillId, sound: SoundController | null): boolean {
  const def = SKILL_NODE_MAP[skillId];
  if (!def || !isSkillAvailable(world, skillId)) return false;

  const isSecret = Boolean(LEVELS[world.levelIndex]?.isSecret);
  const gear = isSecret ? world.secretEquippedGear : world.equippedGear;

  if (gear[def.slot] === skillId) {
    delete gear[def.slot];
    showToast(world, `Unequipped ${def.name}`);
  } else {
    gear[def.slot] = skillId;
    showToast(world, `Equipped ${def.name}`);
  }
  syncPlayerEquipmentEffects(world);
  if (!isSecret) {
    saveEquipment(world.equippedGear);
  }
  sound?.playEquip();
  return true;
}

export function resetSkillTree(world: GameWorld, sound: SoundController | null) {
  world.unlockedSkills.clear();
  world.equippedGear = {};
  syncPlayerEquipmentEffects(world);
  saveSkills(world.unlockedSkills);
  saveEquipment(world.equippedGear);
  sound?.playEquip();
  showToast(world, 'Skill Tree Reset — Points Refunded');
}

export function devUnlockAllSkills(world: GameWorld, sound: SoundController | null) {
  for (const node of SKILL_TREE_NODES) {
    world.unlockedSkills.add(node.id);
    world.equippedGear[node.slot] = node.id;
  }
  syncPlayerEquipmentEffects(world);
  saveSkills(world.unlockedSkills);
  saveEquipment(world.equippedGear);
  sound?.playUnlockSkill();
  showToast(world, 'Dev: All Silver Gear Unlocked & Equipped');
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
  const { stars, bestTimes, completed, secretUnlocked, unlockedAchievements, unlockedSkills, equippedGear } =
    loadSavedProgress();
  const world: GameWorld = {
    phase: 'start',
    levelIndex: 0,
    cols: 19,
    rows: 13,
    grid: [],
    iceGrid: [],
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
      dashCharges: 1,
      maxDashCharges: 1,
      dashDirX: 0,
      dashDirY: 0,
      velX: 0,
      velY: 0,
      onIce: false,
      shieldActive: false,
      shieldUsedThisLevel: false,
      pullTimer: 0,
      pullDuration: 0.12,
      pullStartX: 1.5,
      pullStartY: 1.5,
      pullTargetX: 1.5,
      pullTargetY: 1.5,
      hitTimer: 0,
      hitDuration: 0.24,
      hitDirX: 0,
      hitDirY: 0,
      hitWasShield: false,
      pickupFlashTimer: 0,
      pickupFlashColor: '#facc15',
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
    ceilingLights: [],
    pressurePlates: [],
    runeGates: [],
    gatesUnlocked: false,
    hoveredTarget: null,
    screenShake: 0,
    hitstopTimer: 0,
    defeatTimer: 0,
    defeatAnim: 0,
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
    unlockedSkills,
    equippedGear,
    secretEquippedGear: {},
    secretGearInitialized: false,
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
  world.iceGrid = [];
  world.dragons = [];
  world.projectiles = [];
  world.pickups = [];
  world.pickupBursts = [];
  world.slidingBlocks = [];
  world.particles = [];
  world.dashTrails = [];
  world.ceilingLights = [];
  world.pressurePlates = [];
  world.runeGates = [];
  world.gatesUnlocked = false;
  world.hoveredTarget = null;
  world.screenShake = 0;
  world.hitstopTimer = 0;
  world.defeatTimer = 0;
  world.defeatAnim = 0;
  world.levelTime = 0;
  world.pushCount = 0;
  world.pickupSpawnTimer = 8;
  world.freezeTimer = 0;
  world.speedBoostTimer = lvl.isSecret ? Infinity : 0;
  world.earnedStars = 0;
  world.isNewBestTime = false;

  const dragonPoolKeys = Object.keys(DRAGON_CONFIGS);
  let playerSpawn = { tx: 1, ty: 1 };

  for (let y = 0; y < lvl.rows; y++) {
    const rowArr: TileType[] = [];
    const iceRow: boolean[] = [];
    const line = lvl.map[y];
    for (let x = 0; x < lvl.cols; x++) {
      const ch = line[x] || '#';
      iceRow.push(ch === 'I' || (lvl.biome === 'frost' && ch !== '#'));
      if (ch === '#') {
        rowArr.push(TILE_WALL);
      } else if (ch === 'G') {
        rowArr.push(TILE_WALL);
        world.runeGates.push({
          id: world.nextEntityId++,
          tx: x,
          ty: y,
          open: false,
          openProgress: 0,
        });
      } else if (ch === 'B') {
        rowArr.push(TILE_BLOCK);
      } else {
        rowArr.push(TILE_FLOOR);
        if (ch === 'T') {
          world.pressurePlates.push({
            id: world.nextEntityId++,
            tx: x,
            ty: y,
            pressed: false,
            pressProgress: 0,
          });
        } else if (ch === 'P') {
          playerSpawn = { tx: x, ty: y };
        } else if (ch === 'R' || DRAGON_CONFIGS[ch]) {
          const cfg =
            ch === 'R'
              ? DRAGON_CONFIGS[dragonPoolKeys[Math.floor(Math.random() * dragonPoolKeys.length)]]
              : DRAGON_CONFIGS[ch];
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
            fireRecoilTimer: 0,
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
    world.iceGrid.push(iceRow);
  }

  if (lvl.isSecret && !world.secretGearInitialized) {
    world.secretGearInitialized = true;
    for (const node of SKILL_TREE_NODES) {
      world.secretEquippedGear[node.slot] = node.id;
    }
  }

  const maxDashCharges = isGearEquipped(world, 'tempest_amulet') ? 2 : 1;
  const hasShield = isGearEquipped(world, 'silver_chestplate');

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
    dashCharges: maxDashCharges,
    maxDashCharges,
    dashDirX: 0,
    dashDirY: 0,
    velX: 0,
    velY: 0,
    onIce: Boolean(world.iceGrid[playerSpawn.ty]?.[playerSpawn.tx]),
    shieldActive: hasShield,
    shieldUsedThisLevel: false,
    pullTimer: 0,
    pullDuration: 0.12,
    pullStartX: playerSpawn.tx + 0.5,
    pullStartY: playerSpawn.ty + 0.5,
    pullTargetX: playerSpawn.tx + 0.5,
    pullTargetY: playerSpawn.ty + 0.5,
    hitTimer: 0,
    hitDuration: 0.24,
    hitDirX: 0,
    hitDirY: 0,
    hitWasShield: false,
    pickupFlashTimer: 0,
    pickupFlashColor: '#facc15',
    slowTimer: 0,
    walkPhase: 0,
  };

  world.gridVersion += 1;
  pickDynamicCeilingLights(world);
  spawnRandomPickup(world);
  computeAllDragonsBFS(world, null);
}

function pickDynamicCeilingLights(world: GameWorld) {
  const candidates: Array<{ tx: number; ty: number }> = [];
  for (let y = 1; y < world.rows - 1; y++) {
    for (let x = 1; x < world.cols - 1; x++) {
      if (world.grid[y][x] !== TILE_BLOCK) continue;
      // Avoid blocks immediately hugging the player spawn
      if (Math.hypot(x + 0.5 - world.player.x, y + 0.5 - world.player.y) < 3.0) continue;
      candidates.push({ tx: x, ty: y });
    }
  }
  // Fisher-Yates shuffle for fresh random spots every reset
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }

  const isSecret = Boolean(LEVELS[world.levelIndex]?.isSecret);
  const targetCount = isSecret ? 32 : 24;
  const chosen: Array<{ tx: number; ty: number }> = [];
  const chosenKeys = new Set<string>();
  const spacingPasses = [3.2, 2.0, 1.0];

  for (const minDist of spacingPasses) {
    if (chosen.length >= targetCount) break;
    for (const cand of candidates) {
      if (chosen.length >= targetCount) break;
      const key = `${cand.tx},${cand.ty}`;
      if (chosenKeys.has(key)) continue;
      const tooClose = chosen.some((c) => Math.hypot(c.tx - cand.tx, c.ty - cand.ty) < minDist);
      if (!tooClose) {
        chosen.push(cand);
        chosenKeys.add(key);
      }
    }
  }

  world.ceilingLights = chosen.map((c) => ({
    id: world.nextEntityId++,
    tx: c.tx,
    ty: c.ty,
    lit: false,
    intensity: 0,
    lightSlot: -1,
  }));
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
  const isSecret = Boolean(LEVELS[world.levelIndex]?.isSecret);
  const pool: PickupKind[] = isSecret ? ['freeze'] : ['freeze', 'speed'];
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
  let newlyTrappedCount = 0;

  // First pass: compute each dragon's reachable connected floor component
  for (const d of world.dragons) {
    const dtx = d.moving ? d.tx : Math.floor(d.x);
    const dty = d.moving ? d.ty : Math.floor(d.y);
    d.reachableSet = computeBFS(world, dtx, dty);
    d.reachableCount = d.reachableSet.size;
  }

  // Second pass: trap single dragons (<=1 tile) OR pairs/triples/groups sealed together
  // (when reachable floor tiles <= number of dragons occupying that same pocket)
  for (const d of world.dragons) {
    const dtx = d.moving ? d.tx : Math.floor(d.x);
    const dty = d.moving ? d.ty : Math.floor(d.y);
    let dragonsInPocket = 0;
    for (const other of world.dragons) {
      const otx = other.moving ? other.tx : Math.floor(other.x);
      const oty = other.moving ? other.ty : Math.floor(other.y);
      if (d.reachableSet.has(`${otx},${oty}`)) {
        dragonsInPocket++;
      }
    }

    if (!d.trapped && d.reachableCount <= Math.max(1, dragonsInPocket)) {
      d.trapped = true;
      d.moving = false;
      d.x = dtx + 0.5;
      d.y = dty + 0.5;
      d.tx = dtx;
      d.ty = dty;
      newlyTrappedCount++;
      spawnParticles(world, d.x, d.y, d.type === 'crimson' ? '#fb7185' : '#34d399', 26, 3.4, 0.7);
      spawnParticles(world, d.x, d.y, '#fcd34d', 18, 2.5, 0.8);
    }

    if (d.trapped) trappedCount++;
  }

  if (newlyTrappedCount > 0) {
    sound?.playTrap();
    world.screenShake = Math.max(world.screenShake, GAME_CONFIG.screenShake.heavyHit);
    world.hitstopTimer = Math.max(world.hitstopTimer, GAME_CONFIG.hitstop.heavyImpactSec);
    unlockAchievement(world, 'first_seal', sound);
    if (world.freezeTimer > 0) {
      unlockAchievement(world, 'chrono_master', sound);
    }
    const msg =
      trappedCount === world.dragons.length
        ? 'All Dragons Sealed!'
        : newlyTrappedCount >= 3
          ? 'Triple Dragon Trap!'
          : newlyTrappedCount === 2
            ? 'Double Dragon Trap!'
            : 'Dragon Trapped!';
    showToast(world, msg);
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
        showToast(world, '✨ SECRET CHAMBER UNLOCKED: The Grand Courtyard!');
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
    if (lvl.biome === 'frost' && isGearEquipped(world, 'silver_boots')) {
      unlockAchievement(world, 'frost_strider', sound);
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
    world.screenShake = Math.max(
      world.screenShake,
      GAME_CONFIG.screenShake.pushBase + count * GAME_CONFIG.screenShake.pushPerBlock
    );
  }
  if (count === 3) {
    world.hitstopTimer = Math.max(world.hitstopTimer, GAME_CONFIG.hitstop.chainPushSec);
    unlockAchievement(world, 'triple_threat', sound);
    showToast(world, 'Triple Chain Push!');
  }
  spawnParticles(world, startTx + 0.5 + dirX * 0.4, startTy + 0.5 + dirY * 0.4, '#cbd5e1', 7 + count * 3, 1.8, 0.35);
  computeAllDragonsBFS(world, sound);
  return true;
}

export function canPullCount(
  world: GameWorld,
  blockTx: number,
  blockTy: number,
  dirX: number,
  dirY: number
): number {
  const ptx = Math.floor(world.player.x);
  const pty = Math.floor(world.player.y);
  const backX = ptx - dirX;
  const backY = pty - dirY;

  if (!isInside(world, blockTx, blockTy) || world.grid[blockTy][blockTx] !== TILE_BLOCK) return 0;
  if (!isInside(world, backX, backY) || world.grid[backY][backX] !== TILE_FLOOR) return 0;
  if (isTileOccupiedByDragon(world, backX, backY)) return 0;

  if (isGearEquipped(world, 'silver_gauntlets')) {
    const secondX = blockTx + dirX;
    const secondY = blockTy + dirY;
    if (isInside(world, secondX, secondY) && world.grid[secondY][secondX] === TILE_BLOCK) {
      return 2;
    }
  }
  return 1;
}

export function pullBlock(
  world: GameWorld,
  blockTx: number,
  blockTy: number,
  dirX: number,
  dirY: number,
  sound: SoundController
): boolean {
  if (world.player.pullTimer > 0) return false;
  const pullCount = canPullCount(world, blockTx, blockTy, dirX, dirY);
  if (pullCount === 0) return false;

  const ptx = Math.floor(world.player.x);
  const pty = Math.floor(world.player.y);
  const backX = ptx - dirX;
  const backY = pty - dirY;

  const duration = 0.12;
  world.grid[pty][ptx] = TILE_BLOCK;
  world.slidingBlocks.push({
    fromX: blockTx,
    fromY: blockTy,
    toX: ptx,
    toY: pty,
    progress: 0,
    duration,
  });

  if (pullCount === 2) {
    const secondX = blockTx + dirX;
    const secondY = blockTy + dirY;
    world.grid[blockTy][blockTx] = TILE_BLOCK;
    world.grid[secondY][secondX] = TILE_FLOOR;
    world.slidingBlocks.push({
      fromX: secondX,
      fromY: secondY,
      toX: blockTx,
      toY: blockTy,
      progress: 0,
      duration,
    });
    world.screenShake = Math.max(world.screenShake, GAME_CONFIG.screenShake.pull);
    spawnParticles(world, blockTx + 0.5, blockTy + 0.5, '#e2e8f0', 10, 1.9, 0.4);
    unlockAchievement(world, 'iron_grip', sound);
  } else {
    world.grid[blockTy][blockTx] = TILE_FLOOR;
  }

  world.player.pullStartX = world.player.x;
  world.player.pullStartY = world.player.y;
  world.player.pullTargetX = backX + 0.5;
  world.player.pullTargetY = backY + 0.5;
  world.player.pullDuration = duration;
  world.player.pullTimer = duration;
  world.player.velX = 0;
  world.player.velY = 0;

  world.gridVersion += 1;
  sound.playPull();
  world.pushCount += 1;
  spawnParticles(world, ptx + 0.5, pty + 0.5, pullCount === 2 ? '#e2e8f0' : '#94a3b8', 8 + pullCount * 2, 1.5, 0.35);
  computeAllDragonsBFS(world, sound);
  return true;
}

export function triggerDash(world: GameWorld, input: InputState, sound: SoundController) {
  if (world.phase !== 'playing' || world.defeatTimer > 0 || world.player.dashCharges <= 0 || world.player.dashTimer > 0.04) return;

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

  const isSecondDash = world.player.maxDashCharges > 1 && world.player.dashCharges === 1;
  if (isSecondDash) {
    unlockAchievement(world, 'tempest_dancer', sound);
  }
  world.player.dashCharges = Math.max(0, world.player.dashCharges - 1);
  if (world.player.dashCooldown <= 0) {
    world.player.dashCooldown = world.player.dashMaxCooldown;
  }

  world.player.dashDirX = dx;
  world.player.dashDirY = dy;
  world.player.dashTimer = 0.16;
  world.player.invulnTimer = Math.max(world.player.invulnTimer, 0.24);
  world.screenShake = Math.max(world.screenShake, GAME_CONFIG.screenShake.dash);
  sound.playDash();
  spawnParticles(
    world,
    world.player.x,
    world.player.y,
    isSecondDash ? '#c084fc' : '#38bdf8',
    isSecondDash ? 16 : 12,
    2.4,
    0.4
  );
}

export function triggerPrimaryAction(world: GameWorld, sound: SoundController): boolean {
  if (world.phase !== 'playing' || world.defeatTimer > 0 || !world.hoveredTarget) return false;
  const { tx, ty, dirX, dirY } = world.hoveredTarget;
  return pushBlockChain(world, tx, ty, dirX, dirY, sound);
}

export function triggerSecondaryAction(world: GameWorld, sound: SoundController): boolean {
  if (world.phase !== 'playing' || world.defeatTimer > 0 || !world.hoveredTarget) return false;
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
      const pullCount = canPullCount(world, mtx, mty, dx, dy);
      world.hoveredTarget = {
        tx: mtx,
        ty: mty,
        dirX: dx,
        dirY: dy,
        canPush: chainCount > 0,
        canPull: pullCount > 0,
        chainCount,
        pullCount,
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
    const pullCount = canPullCount(world, adjX, adjY, dirX, dirY);
    world.hoveredTarget = {
      tx: adjX,
      ty: adjY,
      dirX,
      dirY,
      canPush: chainCount > 0,
      canPull: pullCount > 0,
      chainCount,
      pullCount,
    };
  }
}

function damagePlayer(world: GameWorld, sourceX: number, sourceY: number, sound: SoundController) {
  if (world.defeatTimer > 0 || world.phase !== 'playing') return;
  const ang = Math.atan2(world.player.y - sourceY, world.player.x - sourceX);

  if (world.player.shieldActive) {
    world.player.shieldActive = false;
    world.player.shieldUsedThisLevel = true;
    world.player.invulnTimer = 1.15;
    world.player.hitDuration = 0.2;
    world.player.hitTimer = 0.2;
    world.player.hitDirX = Math.cos(ang);
    world.player.hitDirY = Math.sin(ang);
    world.player.hitWasShield = true;
    world.screenShake = Math.max(world.screenShake, GAME_CONFIG.screenShake.dragonAttack);
    sound.playShieldBreak();
    spawnParticles(world, world.player.x, world.player.y, '#e0f2fe', 18, 3.0, 0.55);
    spawnParticles(world, world.player.x, world.player.y, '#38bdf8', 12, 2.4, 0.65);
    showToast(world, 'Silver Shield Absorbed Hit!');
    unlockAchievement(world, 'silver_aegis', sound);
    return;
  }

  world.player.hearts = Math.max(0, world.player.hearts - 1);
  world.player.invulnTimer = 1.25;
  world.player.hitDuration = 0.26;
  world.player.hitTimer = 0.26;
  world.player.hitDirX = Math.cos(ang);
  world.player.hitDirY = Math.sin(ang);
  world.player.hitWasShield = false;
  world.screenShake = Math.max(world.screenShake, GAME_CONFIG.screenShake.dragonTrap);
  sound.playHit();
  spawnParticles(world, world.player.x, world.player.y, '#f43f5e', 18, 2.8, 0.55);
  spawnParticles(world, world.player.x, world.player.y, '#fda4af', 10, 2.0, 0.45);

  if (world.player.hearts <= 0) {
    world.defeatTimer = 1.65;
    world.defeatAnim = 0;
    world.hoveredTarget = null;
    world.player.hitDuration = 0.32;
    world.player.hitTimer = 0.32;
    spawnParticles(world, world.player.x, world.player.y, '#f43f5e', 24, 3.2, 0.55);
    spawnParticles(world, world.player.x, world.player.y, '#fbbf24', 12, 2.2, 0.45);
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
  // Level 1: Responsive kite-friendly pursuit across the 37×25 courtyard
  { chaseRange: 11.5, chaseScale: 1.45, deadEndAvoidChance: 0.0, breakoutChance: 0.0, breakoutAreaThreshold: 0 },
  // Level 2: Strong aggro for kiting Crimson Dragons around obsidian pillars
  { chaseRange: 12.5, chaseScale: 1.35, deadEndAvoidChance: 0.20, breakoutChance: 0.12, breakoutAreaThreshold: 7 },
  // Level 3: Persistent labyrinth pursuit across choke-point doorways
  { chaseRange: 13.5, chaseScale: 1.32, deadEndAvoidChance: 0.30, breakoutChance: 0.22, breakoutAreaThreshold: 9 },
  // Level 4: Relentless frost sanctum hunt
  { chaseRange: 14.5, chaseScale: 1.48, deadEndAvoidChance: 0.40, breakoutChance: 0.32, breakoutAreaThreshold: 10 },
  // Level 5: Citadel apex boss tracking
  { chaseRange: 16.0, chaseScale: 1.38, deadEndAvoidChance: 0.50, breakoutChance: 0.42, breakoutAreaThreshold: 12 },
  // Secret Level 6: High-speed kiting chase with permanent Haste
  { chaseRange: 15.0, chaseScale: 1.45, deadEndAvoidChance: 0.25, breakoutChance: 0.25, breakoutAreaThreshold: 9 },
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
    d.wingPhase += dt * (d.trapped ? 1.0 : isFrozen ? 0.45 : d.chargeTimer > 0 ? 11.5 : 8.5);
    if (d.fireRecoilTimer > 0) {
      d.fireRecoilTimer = Math.max(0, d.fireRecoilTimer - dt);
    }
    if (d.trapped) {
      d.trappedAnim = Math.min(1, d.trappedAnim + dt * 2.5);
      d.chargeTimer = 0;
      d.fireRecoilTimer = 0;
      continue;
    }
    if (isFrozen) {
      d.chargeTimer = 0;
      d.fireRecoilTimer = 0;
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
        const chargeProgress = Math.min(1, Math.max(0, (0.65 - d.chargeTimer) / 0.65));
        if (Math.random() < dt * (14 + chargeProgress * 22)) {
          const cCol =
            d.attackType === 'fire'
              ? Math.random() < 0.35 ? '#fef08a' : '#fb923c'
              : d.attackType === 'frost'
                ? Math.random() < 0.35 ? '#f0f9ff' : '#38bdf8'
                : Math.random() < 0.35 ? '#f5d0fe' : '#c084fc';
          const mouthX = d.x + Math.cos(d.angle) * 0.45;
          const mouthY = d.y + Math.sin(d.angle) * 0.45;
          const spawnAng = Math.random() * Math.PI * 2;
          const spawnDist = 0.52 + Math.random() * 0.35;
          const sx = mouthX + Math.cos(spawnAng) * spawnDist;
          const sy = mouthY + Math.sin(spawnAng) * spawnDist;
          const pullSpd = 1.6 + chargeProgress * 2.4;
          const life = 0.2 + Math.random() * 0.16;
          world.particles.push({
            x: sx,
            y: sy,
            z: 0.32 + Math.random() * 0.45,
            vx: ((mouthX - sx) / spawnDist) * pullSpd,
            vy: ((mouthY - sy) / spawnDist) * pullSpd,
            vz: (0.58 - 0.32) * 1.4,
            color: cCol,
            size: 0.055 + chargeProgress * 0.045,
            life,
            maxLife: life,
          });
        }
        if (d.chargeTimer <= 0) {
          const ang = Math.atan2(world.player.y - d.y, world.player.x - d.x);
          const spd = d.attackType === 'arcane' ? 6.0 : d.attackType === 'fire' ? 5.0 : 4.6;
          const muzzleX = d.x + Math.cos(ang) * 0.44;
          const muzzleY = d.y + Math.sin(ang) * 0.44;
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
          d.fireRecoilTimer = 0.24;
          const primaryCol = d.attackType === 'fire' ? '#fb923c' : d.attackType === 'frost' ? '#38bdf8' : '#c084fc';
          const hotCol = d.attackType === 'fire' ? '#fef08a' : d.attackType === 'frost' ? '#f0f9ff' : '#f5d0fe';
          spawnParticles(world, muzzleX, muzzleY, primaryCol, 10, 2.8, 0.56);
          spawnParticles(world, muzzleX, muzzleY, hotCol, 6, 2.2, 0.58);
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

      // 2. Responsive Kite-Friendly BFS Pursuit (wide aggro + line-of-sight pull + bait commitment)
      const inAggroRange =
        distToPlayer < profile.chaseRange ||
        (distToPlayer < profile.chaseRange + 5 && hasLineOfSight(world, d.x, d.y, world.player.x, world.player.y));
      if (!chosen && inAggroRange && Math.random() < effectiveChaseChance) {
        const bfsStep = findBFSShortestStep(world, d.tx, d.ty, playerTx, playerTy, occupiedKeys);
        if (
          bfsStep &&
          (!avoidDeadEnds || countOpenNeighbors(world, bfsStep[2], bfsStep[3]) > 1 || distToPlayer < 4.5)
        ) {
          chosen = bfsStep;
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
      world.player.pickupFlashTimer = 0.42;
      world.player.pickupFlashColor = burstColor;
      world.screenShake = Math.max(world.screenShake, GAME_CONFIG.screenShake.iceCrack);

      if (pk.kind === 'freeze') {
        world.freezeTimer = 4.5;
        sound.playFreeze();
        spawnParticles(world, pk.x, pk.y, '#38bdf8', 18, 3.1, 0.55);
        spawnParticles(world, pk.x, pk.y, '#e0f2fe', 12, 2.3, 0.72);
        showToast(world, 'Chrono Crystal! Dragons Frozen');
      } else if (pk.kind === 'speed') {
        if (Number.isFinite(world.speedBoostTimer)) {
          world.speedBoostTimer = 6.0;
        }
        world.player.dashCharges = world.player.maxDashCharges;
        world.player.dashCooldown = 0;
        sound.playPickup();
        spawnParticles(world, pk.x, pk.y, '#facc15', 18, 3.4, 0.55);
        spawnParticles(world, pk.x, pk.y, '#fef9c3', 12, 2.5, 0.72);
        showToast(world, 'Haste Sigil! Speed & Dash Refreshed');
      } else if (pk.kind === 'heart') {
        world.player.hearts = Math.min(world.player.maxHearts, world.player.hearts + 1);
        sound.playPickup();
        spawnParticles(world, pk.x, pk.y, '#f43f5e', 18, 2.8, 0.55);
        spawnParticles(world, pk.x, pk.y, '#fde047', 10, 2.1, 0.75);
        showToast(world, 'Heart Elixir! +1 Health');
      }
      world.pickups.splice(i, 1);
    }
  }
}

export function stepWorld(world: GameWorld, input: InputState, rawDt: number, sound: SoundController) {
  const dt = Math.min(rawDt, GAME_CONFIG.simulation.maxDelta);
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
    world.screenShake = Math.max(0, world.screenShake - dt * GAME_CONFIG.screenShake.decayPerSec);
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

  // Pickup collection bursts (~0.68s multi-stage ascension & shockwave)
  for (let i = world.pickupBursts.length - 1; i >= 0; i--) {
    world.pickupBursts[i].progress += dt * 1.48;
    if (world.pickupBursts[i].progress >= 1) world.pickupBursts.splice(i, 1);
  }

  // Dynamic ceiling lights triggered when their specific stone block is moved
  let assignedSlots = 0;
  for (const cl of world.ceilingLights) {
    if (cl.lightSlot >= 0) assignedSlots++;
  }
  for (const cl of world.ceilingLights) {
    if (!cl.lit && world.grid[cl.ty]?.[cl.tx] === TILE_FLOOR) {
      cl.lit = true;
      if (cl.lightSlot < 0 && assignedSlots < 16) {
        cl.lightSlot = assignedSlots++;
      }
      spawnParticles(world, cl.tx + 0.5, cl.ty + 0.5, '#fef3c7', 10, 1.1, 0.25);
    }
    if (cl.lit && cl.intensity < 1) {
      cl.intensity = Math.min(1, cl.intensity + dt * 1.25);
    }
  }

  if (world.phase !== 'playing') return;

  // Dramatic defeat sequence: knight collapses while dragons keep moving before modal appears
  if (world.defeatTimer > 0) {
    world.defeatTimer = Math.max(0, world.defeatTimer - dt);
    world.defeatAnim = Math.min(1, world.defeatAnim + dt * 2.1);
    if (world.player.hitTimer > 0) {
      world.player.hitTimer = Math.max(0, world.player.hitTimer - dt);
      const hitRatio = world.player.hitTimer / Math.max(0.01, world.player.hitDuration);
      world.player.x += world.player.hitDirX * 3.4 * hitRatio * dt;
      world.player.y += world.player.hitDirY * 3.4 * hitRatio * dt;
      resolvePlayerCollisions(world);
    }
    updatePuzzleMechanics(world, dt, sound);
    updateDragons(world, dt, sound);
    updateProjectiles(world, dt, sound);
    if (world.defeatTimer === 0) {
      world.phase = 'defeated';
    }
    return;
  }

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
  if (world.speedBoostTimer > 0 && Number.isFinite(world.speedBoostTimer)) {
    world.speedBoostTimer = Math.max(0, world.speedBoostTimer - dt);
  }
  if (world.player.slowTimer > 0) world.player.slowTimer = Math.max(0, world.player.slowTimer - dt);
  if (world.player.invulnTimer > 0) world.player.invulnTimer = Math.max(0, world.player.invulnTimer - dt);
  if (world.player.hitTimer > 0) world.player.hitTimer = Math.max(0, world.player.hitTimer - dt);
  if (world.player.pickupFlashTimer > 0) world.player.pickupFlashTimer = Math.max(0, world.player.pickupFlashTimer - dt);
  if (world.player.dashCharges < world.player.maxDashCharges) {
    if (world.player.dashCooldown <= 0) {
      world.player.dashCooldown = world.player.dashMaxCooldown;
    }
    world.player.dashCooldown = Math.max(0, world.player.dashCooldown - dt);
    if (world.player.dashCooldown === 0) {
      world.player.dashCharges = Math.min(world.player.maxDashCharges, world.player.dashCharges + 1);
      if (world.player.dashCharges < world.player.maxDashCharges) {
        world.player.dashCooldown = world.player.dashMaxCooldown;
      }
    }
  } else {
    world.player.dashCooldown = 0;
  }

  if (input.pointerActive) {
    world.player.angle = Math.atan2(input.pointerWorldY - world.player.y, input.pointerWorldX - world.player.x);
  }

  const ptxNow = Math.floor(world.player.x);
  const ptyNow = Math.floor(world.player.y);
  const onIce = Boolean(world.iceGrid[ptyNow]?.[ptxNow]);
  world.player.onIce = onIce;
  const hasSilverBoots = isGearEquipped(world, 'silver_boots');
  const slipperyIce = onIce && !hasSilverBoots;

  let vx = 0;
  let vy = 0;
  let ix = 0;
  let iy = 0;

  if (world.player.pullTimer > 0) {
    world.player.pullTimer = Math.max(0, world.player.pullTimer - dt);
    const rawT = 1 - world.player.pullTimer / Math.max(0.01, world.player.pullDuration);
    const ease = 1 - (1 - rawT) * (1 - rawT);
    world.player.x = world.player.pullStartX + (world.player.pullTargetX - world.player.pullStartX) * ease;
    world.player.y = world.player.pullStartY + (world.player.pullTargetY - world.player.pullStartY) * ease;
    world.player.walkPhase += dt * 11;
    world.player.velX = 0;
    world.player.velY = 0;
    if (world.player.pullTimer === 0) {
      resolvePlayerCollisions(world);
    }
  } else if (world.player.dashTimer > 0) {
    world.player.dashTimer -= dt;
    vx = world.player.dashDirX * world.player.speed * 2.85;
    vy = world.player.dashDirY * world.player.speed * 2.85;
    world.player.velX = vx * 0.45;
    world.player.velY = vy * 0.45;
    world.dashTrails.push({ x: world.player.x, y: world.player.y, angle: world.player.angle, life: 1.0 });
  } else {
    ix = (input.d ? 1 : 0) - (input.a ? 1 : 0) + input.joyX;
    iy = (input.s ? 1 : 0) - (input.w ? 1 : 0) + input.joyY;
    const mag = Math.hypot(ix, iy);

    // Hold Right-Click + WASD: drag an adjacent stone block behind the knight in the movement direction
    let startedDragPull = false;
    if (input.rightMouseHeld && mag > 0.2) {
      let dragX = 0;
      let dragY = 0;
      if (Math.abs(ix) >= Math.abs(iy)) {
        dragX = Math.sign(ix);
      } else {
        dragY = Math.sign(iy);
      }
      const blockTx = ptxNow - dragX;
      const blockTy = ptyNow - dragY;
      if (canPullCount(world, blockTx, blockTy, -dragX, -dragY) > 0) {
        pullBlock(world, blockTx, blockTy, -dragX, -dragY, sound);
        startedDragPull = true;
      }
    }

    let targetVx = 0;
    let targetVy = 0;
    if (!startedDragPull && mag > 0.1) {
      let moveSpd = world.player.speed;
      if (hasSilverBoots) moveSpd *= 1.1;
      if (world.speedBoostTimer > 0) moveSpd *= 1.38;
      if (world.player.slowTimer > 0) moveSpd *= 0.6;
      const clampedMag = Math.min(1, mag);
      targetVx = (ix / mag) * moveSpd * clampedMag;
      targetVy = (iy / mag) * moveSpd * clampedMag;
    }

    if (slipperyIce) {
      const accelRate = mag > 0.1 ? 3.8 : 2.1;
      const blend = 1 - Math.exp(-accelRate * dt);
      world.player.velX += (targetVx - world.player.velX) * blend;
      world.player.velY += (targetVy - world.player.velY) * blend;
      if (Math.hypot(world.player.velX, world.player.velY) < 0.08 && mag <= 0.1) {
        world.player.velX = 0;
        world.player.velY = 0;
      }
      vx = world.player.velX;
      vy = world.player.velY;
      const spdNow = Math.hypot(vx, vy);
      if (spdNow > 0.25) {
        world.player.walkPhase += dt * 10 * Math.min(1, spdNow / world.player.speed);
        if (!input.pointerActive) {
          world.player.angle = Math.atan2(vy, vx);
        }
        if (Math.random() < dt * 8) {
          spawnParticles(world, world.player.x, world.player.y, '#bae6fd', 1, 0.75, 0.12);
        }
      }
    } else {
      world.player.velX = targetVx;
      world.player.velY = targetVy;
      vx = targetVx;
      vy = targetVy;
      if (mag > 0.1) {
        const clampedMag = Math.min(1, mag);
        world.player.walkPhase += dt * 13 * clampedMag;
        if (!input.pointerActive) {
          world.player.angle = Math.atan2(vy, vx);
        }
      }
    }
  }

  if (world.player.hitTimer > 0 && world.player.pullTimer <= 0) {
    const hitRatio = world.player.hitTimer / Math.max(0.01, world.player.hitDuration);
    const knockSpd = (world.player.hitWasShield ? 2.8 : 4.2) * hitRatio;
    vx += world.player.hitDirX * knockSpd;
    vy += world.player.hitDirY * knockSpd;
  }

  if (vx !== 0 || vy !== 0) {
    const prevX = world.player.x;
    const prevY = world.player.y;
    world.player.x += vx * dt;
    world.player.y += vy * dt;
    if (world.player.dashTimer <= 0 && !slipperyIce && Math.abs(input.joyX) < 0.1 && Math.abs(input.joyY) < 0.1) {
      applyCornerAssist(world, ix, iy, dt);
    }
    resolvePlayerCollisions(world);
    if (slipperyIce) {
      if (Math.abs(world.player.x - prevX) < Math.abs(vx * dt) * 0.25) world.player.velX *= 0.2;
      if (Math.abs(world.player.y - prevY) < Math.abs(vy * dt) * 0.25) world.player.velY *= 0.2;
    }
  }

  computeHoveredBlock(world, input);
  updatePuzzleMechanics(world, dt, sound);
  updateDragons(world, dt, sound);
  updateProjectiles(world, dt, sound);
  updatePickups(world, dt, sound);
}

function updatePuzzleMechanics(world: GameWorld, dt: number, sound: SoundController) {
  if (world.pressurePlates.length === 0 && world.runeGates.length === 0) return;

  let pressedCount = 0;
  for (const pl of world.pressurePlates) {
    const hasBlock = world.grid[pl.ty]?.[pl.tx] === TILE_BLOCK;
    const playerOn = Math.hypot(world.player.x - (pl.tx + 0.5), world.player.y - (pl.ty + 0.5)) < 0.55;
    const isWeighted = world.gatesUnlocked || hasBlock || playerOn;

    if (isWeighted && !pl.pressed) {
      pl.pressed = true;
      sound.playEquip();
      spawnParticles(world, pl.tx + 0.5, pl.ty + 0.5, '#fbbf24', 12, 1.8, 0.2);
    } else if (!isWeighted && pl.pressed) {
      pl.pressed = false;
    }

    if (pl.pressed) pressedCount++;
    const targetP = pl.pressed ? 1 : 0;
    pl.pressProgress += (targetP - pl.pressProgress) * Math.min(1, dt * 10);
    if (Math.abs(targetP - pl.pressProgress) < 0.005) pl.pressProgress = targetP;
  }

  if (!world.gatesUnlocked && world.pressurePlates.length > 0 && pressedCount === world.pressurePlates.length) {
    world.gatesUnlocked = true;
    for (const gate of world.runeGates) {
      gate.open = true;
      if (isInside(world, gate.tx, gate.ty)) {
        world.grid[gate.ty][gate.tx] = TILE_FLOOR;
      }
      spawnParticles(world, gate.tx + 0.5, gate.ty + 0.5, '#fbbf24', 18, 2.5, 0.5);
      spawnParticles(world, gate.tx + 0.5, gate.ty + 0.5, '#b45309', 12, 1.9, 0.35);
    }
    world.gridVersion += 1;
    world.screenShake = Math.max(world.screenShake, GAME_CONFIG.screenShake.victory);
    sound.playUnlockSkill();
    showToast(world, 'Twin Gates Unsealed! East Wing Open');
    computeAllDragonsBFS(world, sound);
  }

  for (const gate of world.runeGates) {
    const targetO = gate.open ? 1 : 0;
    if (gate.openProgress !== targetO) {
      const step = dt * 1.9;
      gate.openProgress = gate.open
        ? Math.min(1, gate.openProgress + step)
        : Math.max(0, gate.openProgress - step);
    }
  }
}

export function buildHudSnapshot(world: GameWorld): HudSnapshot {
  const lvl = LEVELS[world.levelIndex];
  let trappedCount = 0;
  let reachableArea = 0;
  for (const d of world.dragons) {
    if (d.trapped) trappedCount++;
    else reachableArea += d.reachableCount;
  }

  const isSecret = Boolean(lvl.isSecret);
  return {
    phase: world.phase,
    levelIndex: world.levelIndex,
    levelName: lvl.name,
    levelSubtitle: lvl.subtitle,
    isSecretLevel: isSecret,
    hearts: world.player.hearts,
    maxHearts: world.player.maxHearts,
    shieldActive: world.player.shieldActive,
    shieldEquipped: isGearEquipped(world, 'silver_chestplate'),
    trappedCount,
    totalDragons: world.dragons.length,
    reachableArea: trappedCount === world.dragons.length ? 0 : reachableArea,
    levelTime: world.levelTime,
    parTime: lvl.parTime,
    bestTime: world.bestTimes[world.levelIndex] ?? null,
    isNewBestTime: world.isNewBestTime,
    pushCount: world.pushCount,
    dashRatio:
      world.player.dashCharges >= world.player.maxDashCharges
        ? 1
        : 1 - world.player.dashCooldown / world.player.dashMaxCooldown,
    dashCooldown: world.player.dashCooldown,
    dashCharges: world.player.dashCharges,
    maxDashCharges: world.player.maxDashCharges,
    onIce: world.player.onIce && !isGearEquipped(world, 'silver_boots'),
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
    unlockedSkills: isSecret ? SKILL_TREE_NODES.map((n) => n.id) : Array.from(world.unlockedSkills),
    equippedGear: { ...getActiveGear(world) },
    totalSkillPoints: getTotalSkillPoints(world),
    availableSkillPoints: getAvailableSkillPoints(world),
    toast: world.toast,
    toastKey: world.toastKey,
  };
}
