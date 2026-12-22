export type HeroId = 'stoneguard_knight' | 'runeblade_ranger' | 'frost_warden';
export type SkinId =
  | 'ironbound_classic'
  | 'obsidian_vanguard'
  | 'gilded_dragonlord'
  | 'frostforged_paladin'
  | 'shadow_wraith';

export interface HeroDef {
  id: HeroId;
  name: string;
  role: string;
  tagline: string;
  accent: string;
  available: boolean;
}

export interface SkinDef {
  id: SkinId;
  name: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  swatchPrimary: string;
  swatchSecondary: string;
  description: string;
  available: boolean;
}

export const PLAYER_HEROES: HeroDef[] = [
  {
    id: 'stoneguard_knight',
    name: 'Stoneguard Knight',
    role: 'Vanguard Trapper',
    tagline: 'Master of 3-block chain pushes, heavy pulls, and Silver Relic wards.',
    accent: '#f59e0b',
    available: true,
  },
  {
    id: 'runeblade_ranger',
    name: 'Runeblade Ranger',
    role: 'Agile Scout',
    tagline: 'Coming soon for Multiplayer & Co-op Chambers.',
    accent: '#38bdf8',
    available: false,
  },
  {
    id: 'frost_warden',
    name: 'Frost Warden',
    role: 'Cryo Tactician',
    tagline: 'Coming soon for Multiplayer & Co-op Chambers.',
    accent: '#a855f7',
    available: false,
  },
];

export const KNIGHT_SKINS: SkinDef[] = [
  {
    id: 'ironbound_classic',
    name: 'Ironbound Classic',
    rarity: 'common',
    swatchPrimary: '#94a3b8',
    swatchSecondary: '#f59e0b',
    description: 'Standard forged steel plate and amber crest of the Stoneguard Order.',
    available: true,
  },
  {
    id: 'obsidian_vanguard',
    name: 'Obsidian Vanguard',
    rarity: 'rare',
    swatchPrimary: '#1e1b4b',
    swatchSecondary: '#c084fc',
    description: 'Rune-etched volcanic basalt armor. Custom 3D model coming soon.',
    available: false,
  },
  {
    id: 'frostforged_paladin',
    name: 'Frostforged Paladin',
    rarity: 'epic',
    swatchPrimary: '#0c4a6e',
    swatchSecondary: '#38bdf8',
    description: 'Glacial crystalline plate tempered in the Ice Biome. Coming soon.',
    available: false,
  },
  {
    id: 'gilded_dragonlord',
    name: 'Gilded Dragonlord',
    rarity: 'legendary',
    swatchPrimary: '#78350f',
    swatchSecondary: '#facc15',
    description: 'Royal gold-trimmed dragon-scale armor for 15-Star Legends. Coming soon.',
    available: false,
  },
  {
    id: 'shadow_wraith',
    name: 'Shadow Wraith',
    rarity: 'legendary',
    swatchPrimary: '#0f172a',
    swatchSecondary: '#f43f5e',
    description: 'Spectral dark-iron cloak forged in the Secret Grand Courtyard. Coming soon.',
    available: false,
  },
];
