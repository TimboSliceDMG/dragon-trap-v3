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
    description: 'Discover and enter the hidden 2× Grand Courtyard.',
    rarity: 'epic',
    secret: true,
  },
  {
    id: 'vault_conqueror',
    title: 'Grand Courtyard Conqueror',
    description: 'Seal the dragon inside the Secret 2× Grand Courtyard.',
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
];

export const ACHIEVEMENT_MAP: Record<string, AchievementDef> = Object.fromEntries(
  ACHIEVEMENTS.map((a) => [a.id, a])
);
