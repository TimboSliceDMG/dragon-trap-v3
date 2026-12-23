import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  canPullCount,
  canPushChain,
  computeAllDragonsBFS,
  createInitialWorld,
  getAvailableSkillPoints,
  getSpentSkillPoints,
  getTotalSkillPoints,
  isGearEquipped,
  pullBlock,
  pushBlockChain,
  resetSkillTree,
  syncPlayerEquipmentEffects,
  toggleEquipSkill,
  unlockSkill,
} from './gameEngine';
import type { SoundController } from '../hooks/useSoundEngine';
import {
  TILE_BLOCK,
  TILE_FLOOR,
  TILE_WALL,
  type DragonEntity,
  type GameWorld,
  type TileType,
} from '../types/game';

function createMockSound(): SoundController {
  return {
    playPush: vi.fn(),
    playPull: vi.fn(),
    playTrap: vi.fn(),
    playWin: vi.fn(),
    playLose: vi.fn(),
    playHit: vi.fn(),
    playDash: vi.fn(),
    playPickup: vi.fn(),
    playFireball: vi.fn(),
    playClick: vi.fn(),
    playAchievement: vi.fn(),
    playGate: vi.fn(),
    playPlate: vi.fn(),
    playUnlockSkill: vi.fn(),
    playEquip: vi.fn(),
    playShieldBreak: vi.fn(),
    unlockAudio: vi.fn(),
    setMuted: vi.fn(),
    isMuted: vi.fn(() => false),
    toggleMute: vi.fn(() => false),
    setMusicMuted: vi.fn(),
    isMusicMuted: vi.fn(() => false),
    toggleMusicMute: vi.fn(() => false),
    setMusicTrack: vi.fn(),
    getMusicTrack: vi.fn(() => 0),
    setMusicVolume: vi.fn(),
    getMusicVolume: vi.fn(() => 0.5),
  } as unknown as SoundController;
}

function buildTestGrid(rows: string[]): TileType[][] {
  return rows.map((row) =>
    row.split('').map((ch) => {
      if (ch === '#') return TILE_WALL;
      if (ch === 'B') return TILE_BLOCK;
      return TILE_FLOOR;
    })
  );
}

function makeDragon(id: number, tx: number, ty: number): DragonEntity {
  return {
    id,
    type: 'emerald',
    bodyColor: '#10b981',
    wingColor: '#059669',
    eyeColor: '#fef08a',
    auraColor: '#34d399',
    chaseChance: 0.4,
    attackType: null,
    attackCooldown: 3,
    chargeTimer: 0,
    fireRecoilTimer: 0,
    isElder: false,
    tx,
    ty,
    x: tx + 0.5,
    y: ty + 0.5,
    targetTx: tx,
    targetTy: ty,
    moving: false,
    moveProgress: 0,
    speed: 2,
    angle: 0,
    wingPhase: 0,
    trapped: false,
    trappedAnim: 0,
    reachableSet: new Set<string>(),
    reachableCount: 0,
    lastDirX: 0,
    lastDirY: 0,
    pauseTimer: 0,
  };
}

function setupCustomArena(mapRows: string[], dragons: DragonEntity[] = []): GameWorld {
  const world = createInitialWorld();
  world.phase = 'playing';
  world.grid = buildTestGrid(mapRows);
  world.rows = world.grid.length;
  world.cols = world.grid[0].length;
  world.iceGrid = world.grid.map((r) => r.map(() => false));
  world.dragons = dragons;
  world.slidingBlocks = [];
  world.particles = [];
  world.pushCount = 0;
  return world;
}

describe('Dragon Trap V3 Engine', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('BFS Territory Trapping', () => {
    it('keeps a dragon untrapped when it has 2 or more reachable floor tiles', () => {
      const dragon = makeDragon(1, 2, 1);
      const world = setupCustomArena(
        [
          '#####',
          '#..##',
          '#####',
        ],
        [dragon]
      );

      computeAllDragonsBFS(world, null);
      expect(dragon.reachableCount).toBe(2);
      expect(dragon.trapped).toBe(false);
    });

    it('traps a single dragon when sealed into a 1-tile pocket and completes the level', () => {
      const sound = createMockSound();
      const dragon = makeDragon(1, 1, 1);
      const world = setupCustomArena(
        [
          '#####',
          '#.B.#',
          '#####',
        ],
        [dragon]
      );

      computeAllDragonsBFS(world, sound);
      expect(dragon.reachableCount).toBe(1);
      expect(dragon.trapped).toBe(true);
      expect(world.phase).toBe('level_complete');
      expect(sound.playTrap).toHaveBeenCalledTimes(1);
      expect(sound.playWin).toHaveBeenCalledTimes(1);
    });

    it('traps a pair of dragons sealed together in a 2-tile pocket', () => {
      const sound = createMockSound();
      const d1 = makeDragon(1, 1, 1);
      const d2 = makeDragon(2, 2, 1);
      const world = setupCustomArena(
        [
          '######',
          '#..B.#',
          '######',
        ],
        [d1, d2]
      );
      world.levelTime = 20;

      computeAllDragonsBFS(world, sound);
      expect(d1.reachableCount).toBe(2);
      expect(d2.reachableCount).toBe(2);
      expect(d1.trapped).toBe(true);
      expect(d2.trapped).toBe(true);
      expect(world.toast).toBe('All Dragons Sealed!');
    });
  });

  describe('3-Block Chain Push Rules', () => {
    it('allows pushing 1, 2, or 3 consecutive blocks into an open floor tile', () => {
      const sound = createMockSound();
      const world = setupCustomArena([
        '#######',
        '#BBB..#',
        '#######',
      ]);

      expect(canPushChain(world, 1, 1, 1, 0)).toBe(3);
      const pushed = pushBlockChain(world, 1, 1, 1, 0, sound);
      expect(pushed).toBe(true);
      expect(world.grid[1][1]).toBe(TILE_FLOOR);
      expect(world.grid[1][2]).toBe(TILE_BLOCK);
      expect(world.grid[1][3]).toBe(TILE_BLOCK);
      expect(world.grid[1][4]).toBe(TILE_BLOCK);
      expect(world.pushCount).toBe(1);
      expect(world.unlockedAchievements.has('triple_threat')).toBe(true);
      expect(sound.playPush).toHaveBeenCalledWith(3);
    });

    it('rejects a 4-block chain push even when floor space exists after the 4th block', () => {
      const sound = createMockSound();
      const world = setupCustomArena([
        '########',
        '#BBBB..#',
        '########',
      ]);

      expect(canPushChain(world, 1, 1, 1, 0)).toBe(0);
      expect(pushBlockChain(world, 1, 1, 1, 0, sound)).toBe(false);
    });

    it('rejects pushing blocks into a wall or a dragon-occupied tile', () => {
      const dragon = makeDragon(1, 3, 1);
      const world = setupCustomArena(
        [
          '######',
          '#BB..#',
          '#BB###',
          '######',
        ],
        [dragon]
      );

      // Row 1 has dragon at (3,1)
      expect(canPushChain(world, 1, 1, 1, 0)).toBe(0);
      // Row 2 has wall at (3,2)
      expect(canPushChain(world, 1, 2, 1, 0)).toBe(0);
    });
  });

  describe('Silver Relic Stats & Skill Tree', () => {
    it('tracks star skill points, unlocks relics, and applies Silver Relic stats', () => {
      const sound = createMockSound();
      const world = setupCustomArena([
        '#######',
        '#..BB.#',
        '#######',
      ]);
      world.unlockedSkills.clear();
      world.equippedGear = {};
      world.levelStars = { 0: 3, 1: 3, 2: 3, 3: 3 }; // 12 total points

      expect(getTotalSkillPoints(world)).toBe(12);
      expect(getSpentSkillPoints(world)).toBe(0);
      expect(getAvailableSkillPoints(world)).toBe(12);

      // Unlock Silver Gauntlets (cost 1) -> enables 2-block pull
      expect(unlockSkill(world, 'silver_gauntlets', sound)).toBe(true);
      expect(isGearEquipped(world, 'silver_gauntlets')).toBe(true);
      expect(getAvailableSkillPoints(world)).toBe(11);

      world.player.x = 2.5;
      world.player.y = 1.5;
      expect(canPullCount(world, 3, 1, 1, 0)).toBe(2);
      expect(pullBlock(world, 3, 1, 1, 0, sound)).toBe(true);
      expect(world.grid[1][2]).toBe(TILE_BLOCK);
      expect(world.grid[1][3]).toBe(TILE_BLOCK);
      expect(world.grid[1][4]).toBe(TILE_FLOOR);

      // Unlock Tempest Amulet (cost 4) -> grants 2 dash charges
      expect(unlockSkill(world, 'tempest_amulet', sound)).toBe(true);
      expect(world.player.maxDashCharges).toBe(2);
      expect(world.player.dashCharges).toBe(2);

      // Unlock Silver Chestplate (cost 3) -> activates first-hit shield
      expect(unlockSkill(world, 'silver_chestplate', sound)).toBe(true);
      expect(world.player.shieldActive).toBe(true);

      // Unequipping Tempest Amulet drops maxDashCharges back to 1
      expect(toggleEquipSkill(world, 'tempest_amulet', sound)).toBe(true);
      expect(isGearEquipped(world, 'tempest_amulet')).toBe(false);
      expect(world.player.maxDashCharges).toBe(1);
      expect(world.player.dashCharges).toBe(1);

      // Resetting refunds all points and clears shield
      resetSkillTree(world, sound);
      syncPlayerEquipmentEffects(world);
      expect(getSpentSkillPoints(world)).toBe(0);
      expect(getAvailableSkillPoints(world)).toBe(12);
      expect(world.player.shieldActive).toBe(false);
    });

    it('blocks unlocking a Silver Relic when available star points are insufficient', () => {
      const sound = createMockSound();
      const world = createInitialWorld();
      world.unlockedSkills.clear();
      world.equippedGear = {};
      world.levelStars = { 0: 2 }; // Only 2 points

      // Tempest Amulet costs 4 points
      expect(unlockSkill(world, 'tempest_amulet', sound)).toBe(false);
      expect(world.unlockedSkills.has('tempest_amulet')).toBe(false);
    });
  });
});
