import { useRef } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import {
  Check,
  Footprints,
  Gem,
  Hand,
  Lock,
  RotateCcw,
  Shield,
  Sparkles,
  Star,
  Swords,
  X,
} from 'lucide-react';
import { EQUIPMENT_SLOTS, SKILL_NODE_MAP, SKILL_TREE_NODES } from '../../data/skills';
import type { EquipmentSlot, HudSnapshot, SkillId } from '../../types/game';

interface ArmoryModalProps {
  open: boolean;
  hud: HudSnapshot;
  reduceMotion?: boolean;
  onClose: () => void;
  onUnlockSkill: (skillId: SkillId) => void;
  onToggleEquip: (skillId: SkillId) => void;
  onResetTree: () => void;
  onDevUnlockAll: () => void;
}

function SlotIcon({ slot, className = 'w-5 h-5' }: { slot: EquipmentSlot; className?: string }) {
  switch (slot) {
    case 'hands':
      return <Hand className={className} />;
    case 'feet':
      return <Footprints className={className} />;
    case 'chest':
      return <Shield className={className} />;
    case 'amulet':
      return <Gem className={className} />;
  }
}

export function ArmoryModal({
  open,
  hud,
  reduceMotion = false,
  onClose,
  onUnlockSkill,
  onToggleEquip,
  onResetTree,
  onDevUnlockAll,
}: ArmoryModalProps) {
  const cardRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (open && cardRef.current && !reduceMotion) {
        gsap.fromTo(
          cardRef.current,
          { opacity: 0, y: 20, scale: 0.96 },
          { opacity: 1, y: 0, scale: 1, duration: 0.32, ease: 'power3.out' }
        );
      }
    },
    { dependencies: [open, reduceMotion] }
  );

  if (!open) return null;

  const unlockedSet = new Set(hud.unlockedSkills);
  const equippedCount = Object.values(hud.equippedGear).filter(Boolean).length;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/82 backdrop-blur-md flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        ref={cardRef}
        onClick={(e) => e.stopPropagation()}
        className="bg-gradient-to-b from-[#151c2e] to-[#0b0f1a] border border-slate-600/65 rounded-3xl max-w-4xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-[0_28px_90px_rgba(0,0,0,0.92)]"
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-4 border-b border-slate-800/90">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-slate-200/25 via-sky-400/20 to-violet-500/25 border border-sky-300/45 flex items-center justify-center shadow-[0_0_18px_rgba(125,211,252,0.2)]">
              <Swords className="w-5 h-5 text-sky-200" />
            </div>
            <div>
              <h3 className="font-fantasy text-lg sm:text-xl font-extrabold text-slate-100 tracking-wide">
                ARMORY &amp; SKILL TREE
              </h3>
              <p className="text-xs text-slate-400">
                Spend Chamber Stars to unlock Silver Relics, then equip or unequip them anytime.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {hud.isSecretLevel && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-500/20 border border-violet-400/55 text-xs font-bold text-violet-200">
                <Sparkles className="w-3.5 h-3.5 text-violet-300" />
                Secret Trial: Full Armory
              </div>
            )}
            {/* Skill Points Pill */}
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-400/45 text-xs">
              <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
              <span className="font-extrabold text-amber-200">{hud.availableSkillPoints}</span>
              <span className="text-amber-300/75 font-medium">/ {hud.totalSkillPoints} SP</span>
            </div>

            {hud.unlockedSkills.length > 0 && (
              <button
                onClick={onResetTree}
                title="Refund all spent Skill Points"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-800/85 border border-slate-700 text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-700 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Reset</span>
              </button>
            )}

            {import.meta.env.DEV && hud.unlockedSkills.length < SKILL_TREE_NODES.length && (
              <button
                onClick={onDevUnlockAll}
                title="Local Dev: Unlock & equip all Silver gear"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-500/15 border border-dashed border-amber-400/55 text-xs font-bold text-amber-200 hover:bg-amber-500/25 transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Dev Unlock
              </button>
            )}

            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800/80 border border-slate-700 text-slate-300 hover:text-white hover:bg-slate-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6">
          {/* 1. VISUAL SKILL TREE */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                Silver Relic Skill Tree
              </h4>
              <span className="text-[11px] text-slate-400">
                Earn ★ by sealing chambers (1★ = 1 Skill Point)
              </span>
            </div>

            <div className="relative rounded-2xl bg-[#090d18]/90 border border-slate-800/90 p-4 sm:p-5 overflow-hidden">
              {/* Root Node */}
              <div className="flex flex-col items-center relative z-10">
                <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-2xl bg-gradient-to-r from-amber-500/20 via-slate-800/90 to-amber-500/20 border border-amber-400/60 shadow-[0_0_24px_rgba(245,184,65,0.2)]">
                  <div className="w-7 h-7 rounded-lg bg-amber-400/20 border border-amber-300/60 flex items-center justify-center">
                    <Swords className="w-4 h-4 text-amber-300" />
                  </div>
                  <div className="text-left">
                    <div className="text-xs font-extrabold text-amber-200 tracking-wide">KNIGHT&apos;S OATH</div>
                    <div className="text-[10px] text-slate-400">Base Mastery · Push ×3 · Pull ×1 · Dash ×1</div>
                  </div>
                </div>
              </div>

              {/* Branching SVG Connectors (desktop) */}
              <svg
                viewBox="0 0 100 22"
                preserveAspectRatio="none"
                className="hidden md:block w-full h-9 -my-0.5 pointer-events-none"
              >
                {SKILL_TREE_NODES.map((node, idx) => {
                  const targetX = 12.5 + idx * 25;
                  const unlocked = unlockedSet.has(node.id);
                  const equipped = hud.equippedGear[node.slot] === node.id;
                  const stroke = equipped ? '#38bdf8' : unlocked ? '#cbd5e1' : '#334155';
                  return (
                    <path
                      key={node.id}
                      d={`M 50 0 C 50 12, ${targetX} 10, ${targetX} 22`}
                      fill="none"
                      stroke={stroke}
                      strokeWidth={equipped ? 0.9 : unlocked ? 0.65 : 0.45}
                      strokeDasharray={unlocked ? undefined : '1.5 1.5'}
                      opacity={unlocked ? 0.9 : 0.65}
                    />
                  );
                })}
              </svg>

              {/* Skill Branch Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 mt-3 md:mt-0 relative z-10">
                {SKILL_TREE_NODES.map((node) => {
                  const unlocked = unlockedSet.has(node.id);
                  const equipped = hud.equippedGear[node.slot] === node.id;
                  const canAfford = hud.availableSkillPoints >= node.cost;

                  return (
                    <div
                      key={node.id}
                      className={`flex flex-col justify-between rounded-2xl p-3.5 border transition-all ${
                        equipped
                          ? 'bg-gradient-to-b from-sky-500/18 to-[#101729] border-sky-400/75 shadow-[0_0_24px_rgba(56,189,248,0.2)]'
                          : unlocked
                            ? 'bg-[#101627]/95 border-slate-500/70'
                            : canAfford
                              ? 'bg-[#111728]/90 border-amber-400/55 shadow-[0_0_16px_rgba(251,191,36,0.12)]'
                              : 'bg-[#0b101c]/85 border-slate-800/90 opacity-80'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center border shrink-0 ${
                              equipped
                                ? 'bg-sky-400/20 border-sky-300/70 text-sky-200'
                                : unlocked
                                  ? 'bg-slate-200/15 border-slate-400/60 text-slate-200'
                                  : 'bg-slate-900 border-slate-700/80 text-slate-400'
                            }`}
                          >
                            <SlotIcon slot={node.slot} className="w-4 h-4" />
                          </div>

                          {equipped ? (
                            <span className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-sky-400/20 border border-sky-300/60 text-sky-200">
                              <Check className="w-2.5 h-2.5" /> Equipped
                            </span>
                          ) : unlocked ? (
                            <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/45 text-emerald-300">
                              Unlocked
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/45 text-amber-200">
                              {node.cost}
                              <Star className="w-2.5 h-2.5 text-amber-400 fill-amber-400" />
                            </span>
                          )}
                        </div>

                        <div className="text-sm font-extrabold text-white leading-tight">{node.name}</div>
                        <div className="text-[11px] font-semibold text-sky-300/95 mt-0.5">{node.tagline}</div>
                        <p className="text-[11px] text-slate-400 mt-1.5 leading-snug">{node.description}</p>
                      </div>

                      <div className="mt-3 pt-2.5 border-t border-slate-800/80">
                        {!unlocked ? (
                          <button
                            disabled={!canAfford}
                            onClick={() => onUnlockSkill(node.id)}
                            className={`w-full py-1.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                              canAfford
                                ? 'bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 hover:brightness-110 cursor-pointer shadow'
                                : 'bg-slate-900 border border-slate-800 text-slate-500 cursor-not-allowed'
                            }`}
                          >
                            {canAfford ? (
                              <>Unlock ({node.cost} SP)</>
                            ) : (
                              <>
                                <Lock className="w-3 h-3" /> Need {node.cost} SP
                              </>
                            )}
                          </button>
                        ) : (
                          <button
                            onClick={() => onToggleEquip(node.id)}
                            className={`w-full py-1.5 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                              equipped
                                ? 'bg-slate-800 border border-slate-600 text-slate-200 hover:bg-slate-700'
                                : 'bg-sky-500/20 border border-sky-400/60 text-sky-200 hover:bg-sky-500/30'
                            }`}
                          >
                            {equipped ? 'Unequip' : 'Equip'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 2. EQUIPMENT LOADOUT UI */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-300 flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-sky-300" />
                Active Equipment Loadout ({equippedCount} / {EQUIPMENT_SLOTS.length})
              </h4>
              <span className="text-[11px] text-slate-400">Toggle gear on/off to customize your run</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {EQUIPMENT_SLOTS.map(({ slot, label, emptyHint }) => {
                const equippedId = hud.equippedGear[slot];
                const equippedDef = equippedId ? SKILL_NODE_MAP[equippedId] : null;
                const slotSkill = SKILL_TREE_NODES.find((n) => n.slot === slot);
                const isSlotUnlocked = slotSkill ? unlockedSet.has(slotSkill.id) : false;

                return (
                  <div
                    key={slot}
                    className={`rounded-2xl p-3.5 border transition-all flex flex-col justify-between ${
                      equippedDef
                        ? 'bg-gradient-to-br from-sky-500/14 to-[#0f1628] border-sky-400/60'
                        : 'bg-[#0b101d]/90 border-slate-800/90'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                        {label} Slot
                      </span>
                      <SlotIcon
                        slot={slot}
                        className={`w-4 h-4 ${equippedDef ? 'text-sky-300' : 'text-slate-600'}`}
                      />
                    </div>

                    {equippedDef ? (
                      <div>
                        <div className="text-xs font-extrabold text-white">{equippedDef.name}</div>
                        <div className="text-[11px] text-sky-300/90 mt-0.5">{equippedDef.tagline}</div>
                      </div>
                    ) : (
                      <div>
                        <div className="text-xs font-bold text-slate-500">Empty</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{emptyHint}</div>
                      </div>
                    )}

                    <div className="mt-3">
                      {slotSkill && isSlotUnlocked ? (
                        <button
                          onClick={() => onToggleEquip(slotSkill.id)}
                          className={`w-full py-1.5 rounded-xl text-[11px] font-bold transition-colors cursor-pointer ${
                            equippedDef
                              ? 'bg-slate-800/90 border border-slate-600/80 text-slate-200 hover:bg-slate-700'
                              : 'bg-sky-500/20 border border-sky-400/50 text-sky-200 hover:bg-sky-500/30'
                          }`}
                        >
                          {equippedDef ? 'Unequip' : `Equip ${slotSkill.shortName}`}
                        </button>
                      ) : (
                        <div className="w-full py-1.5 rounded-xl text-[11px] font-semibold text-center bg-slate-900/80 border border-slate-800 text-slate-500">
                          Unlock in Skill Tree
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
