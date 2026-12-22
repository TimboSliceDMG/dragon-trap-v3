export type GamePhase = 'start' | 'playing' | 'level_complete' | 'defeated' | 'victory';

export const TILE_FLOOR = 0;
export const TILE_WALL = 1;
export const TILE_BLOCK = 2;

export type TileType = typeof TILE_FLOOR | typeof TILE_WALL | typeof TILE_BLOCK;

export type DragonType = 'emerald' | 'crimson' | 'amber' | 'sapphire' | 'amethyst';
export type AttackType = 'fire' | 'frost' | 'arcane' | null;
export type PickupKind = 'freeze' | 'speed' | 'heart';

export interface LevelTheme {
  floorA: string;
  floorB: string;
  wallMain: string;
  wallTop: string;
  pillarA: string;
  pillarB: string;
  runeHex: string;
  blockA: string;
  blockB: string;
  ambientColor: string;
  fogColor: string;
  torchColor: string;
}

export type FloorBiome = 'courtyard' | 'obsidian' | 'labyrinth' | 'frost' | 'citadel' | 'astral';

export interface LevelConfig {
  id: number;
  name: string;
  shortName: string;
  subtitle: string;
  biome: FloorBiome;
  cols: number;
  rows: number;
  parTime: number;
  isSecret?: boolean;
  theme: LevelTheme;
  map: string[];
}

export type AchievementRarity = 'common' | 'rare' | 'epic' | 'legendary';

export type SkillId = 'silver_gauntlets' | 'silver_boots' | 'silver_chestplate' | 'tempest_amulet';
export type EquipmentSlot = 'hands' | 'feet' | 'chest' | 'amulet';
export type EquippedGear = Partial<Record<EquipmentSlot, SkillId>>;

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  rarity: AchievementRarity;
  secret?: boolean;
}

export interface DragonConfig {
  type: DragonType;
  speed: number;
  chaseChance: number;
  body: string;
  wing: string;
  eye: string;
  aura: string | null;
  attackType: AttackType;
  isElder?: boolean;
}

export interface PlayerEntity {
  x: number;
  y: number;
  radius: number;
  speed: number;
  angle: number;
  hearts: number;
  maxHearts: number;
  invulnTimer: number;
  dashTimer: number;
  dashCooldown: number;
  dashMaxCooldown: number;
  dashCharges: number;
  maxDashCharges: number;
  dashDirX: number;
  dashDirY: number;
  velX: number;
  velY: number;
  onIce: boolean;
  shieldActive: boolean;
  shieldUsedThisLevel: boolean;
  pullTimer: number;
  pullDuration: number;
  pullStartX: number;
  pullStartY: number;
  pullTargetX: number;
  pullTargetY: number;
  hitTimer: number;
  hitDuration: number;
  hitDirX: number;
  hitDirY: number;
  hitWasShield: boolean;
  pickupFlashTimer: number;
  pickupFlashColor: string;
  slowTimer: number;
  walkPhase: number;
}

export interface DragonEntity {
  id: number;
  type: DragonType;
  bodyColor: string;
  wingColor: string;
  eyeColor: string;
  auraColor: string | null;
  chaseChance: number;
  attackType: AttackType;
  attackCooldown: number;
  chargeTimer: number;
  fireRecoilTimer: number;
  isElder: boolean;
  tx: number;
  ty: number;
  x: number;
  y: number;
  targetTx: number;
  targetTy: number;
  moving: boolean;
  moveProgress: number;
  speed: number;
  angle: number;
  wingPhase: number;
  trapped: boolean;
  trappedAnim: number;
  reachableSet: Set<string>;
  reachableCount: number;
  lastDirX: number;
  lastDirY: number;
  pauseTimer: number;
}

export interface ProjectileEntity {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  type: Exclude<AttackType, null>;
  radius: number;
  life: number;
}

export interface PickupEntity {
  id: number;
  tx: number;
  ty: number;
  x: number;
  y: number;
  kind: PickupKind;
  bobPhase: number;
}

export interface PickupBurst {
  id: number;
  x: number;
  y: number;
  kind: PickupKind;
  color: string;
  progress: number;
}

export interface SlidingBlock {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  progress: number;
  duration: number;
}

export interface ParticleEntity {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
}

export interface DashTrail {
  x: number;
  y: number;
  angle: number;
  life: number;
}

export interface CeilingLightSpot {
  id: number;
  tx: number;
  ty: number;
  lit: boolean;
  intensity: number;
  lightSlot: number;
}

export interface PressurePlateEntity {
  id: number;
  tx: number;
  ty: number;
  pressed: boolean;
  pressProgress: number;
}

export interface RuneGateEntity {
  id: number;
  tx: number;
  ty: number;
  open: boolean;
  openProgress: number;
}

export interface HoveredTarget {
  tx: number;
  ty: number;
  dirX: number;
  dirY: number;
  canPush: boolean;
  canPull: boolean;
  chainCount: number;
  pullCount: number;
}

export interface InputState {
  w: boolean;
  a: boolean;
  s: boolean;
  d: boolean;
  joyX: number;
  joyY: number;
  pointerWorldX: number;
  pointerWorldY: number;
  pointerActive: boolean;
  rightMouseHeld: boolean;
}

export interface HudSnapshot {
  phase: GamePhase;
  levelIndex: number;
  levelName: string;
  levelSubtitle: string;
  isSecretLevel: boolean;
  hearts: number;
  maxHearts: number;
  shieldActive: boolean;
  shieldEquipped: boolean;
  trappedCount: number;
  totalDragons: number;
  reachableArea: number;
  levelTime: number;
  parTime: number;
  bestTime: number | null;
  isNewBestTime: boolean;
  pushCount: number;
  dashRatio: number;
  dashCooldown: number;
  dashCharges: number;
  maxDashCharges: number;
  onIce: boolean;
  freezeTimer: number;
  speedBoostTimer: number;
  slowTimer: number;
  earnedStars: number;
  levelStars: Record<number, number>;
  bestTimes: Record<number, number>;
  completedLevels: number[];
  secretUnlocked: boolean;
  unlockedAchievements: string[];
  recentAchievementId: string | null;
  achievementPopupKey: number;
  unlockedSkills: SkillId[];
  equippedGear: EquippedGear;
  totalSkillPoints: number;
  availableSkillPoints: number;
  toast: string | null;
  toastKey: number;
}

export interface GameWorld {
  phase: GamePhase;
  levelIndex: number;
  cols: number;
  rows: number;
  grid: TileType[][];
  iceGrid: boolean[][];
  player: PlayerEntity;
  dragons: DragonEntity[];
  projectiles: ProjectileEntity[];
  pickups: PickupEntity[];
  pickupBursts: PickupBurst[];
  slidingBlocks: SlidingBlock[];
  particles: ParticleEntity[];
  dashTrails: DashTrail[];
  ceilingLights: CeilingLightSpot[];
  pressurePlates: PressurePlateEntity[];
  runeGates: RuneGateEntity[];
  gatesUnlocked: boolean;
  hoveredTarget: HoveredTarget | null;
  screenShake: number;
  hitstopTimer: number;
  defeatTimer: number;
  defeatAnim: number;
  globalTime: number;
  levelTime: number;
  pushCount: number;
  pickupSpawnTimer: number;
  freezeTimer: number;
  speedBoostTimer: number;
  earnedStars: number;
  isNewBestTime: boolean;
  levelStars: Record<number, number>;
  bestTimes: Record<number, number>;
  completedLevels: Set<number>;
  secretUnlocked: boolean;
  unlockedAchievements: Set<string>;
  recentAchievementId: string | null;
  achievementPopupTimer: number;
  achievementPopupKey: number;
  unlockedSkills: Set<SkillId>;
  equippedGear: EquippedGear;
  secretEquippedGear: EquippedGear;
  secretGearInitialized: boolean;
  toast: string | null;
  toastTimer: number;
  toastKey: number;
  nextEntityId: number;
  gridVersion: number;
}
