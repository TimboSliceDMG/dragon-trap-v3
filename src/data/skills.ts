import type { EquipmentSlot, SkillId } from '../types/game';

export interface SkillNodeDef {
  id: SkillId;
  name: string;
  shortName: string;
  slot: EquipmentSlot;
  cost: number;
  tagline: string;
  description: string;
  accentHex: string;
  /** Normalized tree position (0..100) for visual skill tree layout */
  treeX: number;
  treeY: number;
  requires?: SkillId[];
}

export const EQUIPMENT_SLOTS: Array<{
  slot: EquipmentSlot;
  label: string;
  emptyHint: string;
}> = [
  { slot: 'hands', label: 'Hands', emptyHint: 'Standard Pull (1 Block)' },
  { slot: 'feet', label: 'Feet', emptyHint: 'Standard Boots (Slips on Ice)' },
  { slot: 'chest', label: 'Chest', emptyHint: 'No Shield Ward' },
  { slot: 'amulet', label: 'Amulet', emptyHint: 'Single Dash (1 Charge)' },
];

export const SKILL_TREE_NODES: SkillNodeDef[] = [
  {
    id: 'silver_gauntlets',
    name: 'Silver Gauntlets',
    shortName: 'Gauntlets',
    slot: 'hands',
    cost: 1,
    tagline: 'Double Block Pull (×2)',
    description:
      'Forged silver grip lets you pull up to 2 stone blocks in a line at once when pulling backward.',
    accentHex: '#e2e8f0',
    treeX: 20,
    treeY: 66,
  },
  {
    id: 'silver_boots',
    name: 'Silver Boots',
    shortName: 'Boots',
    slot: 'feet',
    cost: 2,
    tagline: '+10% Speed & Ice Traction',
    description:
      'Cleated silver sabatons boost movement speed by 10% (stacks with Haste) and prevent slipping on ice floor tiles.',
    accentHex: '#7dd3fc',
    treeX: 40,
    treeY: 66,
  },
  {
    id: 'silver_chestplate',
    name: 'Silver Chestplate',
    shortName: 'Chestplate',
    slot: 'chest',
    cost: 3,
    tagline: 'First-Hit Silver Shield',
    description:
      'Grants a gleaming silver ward each chamber. The first hit shatters the shield instead of costing a heart.',
    accentHex: '#a5f3fc',
    treeX: 60,
    treeY: 66,
  },
  {
    id: 'tempest_amulet',
    name: 'Tempest Amulet',
    shortName: 'Amulet',
    slot: 'amulet',
    cost: 4,
    tagline: 'Double Dash (2 Charges)',
    description:
      'Stores 2 consecutive dash charges when equipped, letting you chain two rapid dashes through danger.',
    accentHex: '#c084fc',
    treeX: 80,
    treeY: 66,
  },
];

export const SKILL_NODE_MAP: Record<SkillId, SkillNodeDef> = SKILL_TREE_NODES.reduce(
  (acc, node) => {
    acc[node.id] = node;
    return acc;
  },
  {} as Record<SkillId, SkillNodeDef>
);
