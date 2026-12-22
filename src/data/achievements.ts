import type { AchievementDef } from '../types/game';

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_seal',
    title: 'First Seal',
    description: 'Trap your very first dragon in stone.',
    rarity: 'common',
  },
  {
    id: 'triple_threat',
    title: 'Triple Threat',
    description: 'Shove a chain of 3 stone blocks in a single push.',
    rarity: 'common',
  },
  {
    id: 'untouchable',
    title: 'Untouchable',
    description: 'Secure any chamber with all 3 hearts intact.',
    rarity: 'rare',
  },
  {
    id: 'chrono_master',
    title: 'Chrono Master',
    description: 'Seal a dragon while it is frozen by a Chrono Crystal.',
    rarity: 'rare',
  },
  {
    id: 'quick_draw',
    title: 'Quick Draw (15s)',
    description: 'Trap the Courtyard Dragon in 15 seconds or under to unlock the Secret Chamber.',
    rarity: 'epic',
  },
  {
    id: 'secret_seeker',
    title: 'Secret Seeker',
    description: 'Discover and enter the hidden Grand Courtyard.',
    rarity: 'epic',
    secret: true,
  },
  {
    id: 'vault_conqueror',
    title: 'Grand Courtyard Conqueror',
    description: 'Seal both random dragons inside the Secret Grand Courtyard.',
    rarity: 'legendary',
    secret: true,
  },
  {
    id: 'grand_trapper',
    title: 'Grand Trapper',
    description: 'Complete all 5 core dungeon chambers.',
    rarity: 'epic',
  },
  {
    id: 'perfectionist',
    title: '15-Star Legend',
    description: 'Earn 3 Stars on all 5 core chambers.',
    rarity: 'legendary',
  },
  {
    id: 'speedrunner',
    title: 'Dungeon Speedrunner',
    description: 'Clear any chamber in half its Par Time or less.',
    rarity: 'legendary',
  },
  {
    id: 'relic_forged',
    title: 'Relic Forged',
    description: 'Unlock your first Silver Relic in the Armory.',
    rarity: 'common',
  },
  {
    id: 'iron_grip',
    title: 'Iron Grip',
    description: 'Pull 2 stone blocks at once using the Silver Gauntlets.',
    rarity: 'common',
  },
  {
    id: 'silver_aegis',
    title: 'Silver Aegis',
    description: 'Absorb a dragon attack with the Silver Chestplate ward.',
    rarity: 'rare',
  },
  {
    id: 'tempest_dancer',
    title: 'Tempest Dancer',
    description: 'Unleash a second dash charge with the Tempest Amulet.',
    rarity: 'rare',
  },
  {
    id: 'frost_strider',
    title: 'Frost Strider',
    description: 'Secure a frozen Ice Biome chamber while wearing the Silver Boots.',
    rarity: 'rare',
  },
  {
    id: 'silver_knight',
    title: 'Knight of Silver',
    description: 'Unlock all 4 Silver Relics in the Armory.',
    rarity: 'epic',
  },
];

export const ACHIEVEMENT_MAP: Record<string, AchievementDef> = Object.fromEntries(
  ACHIEVEMENTS.map((a) => [a.id, a])
);
