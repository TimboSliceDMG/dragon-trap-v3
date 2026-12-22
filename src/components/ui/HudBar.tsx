import { useEffect, useState } from 'react';
import {
  Award,
  Clock,
  Flame,
  Footprints,
  Gem,
  Hand,
  Heart,
  Home,
  Lock,
  RotateCcw,
  Shield,
  Swords,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { LEVELS } from '../../data/levels';
import { SKILL_TREE_NODES } from '../../data/skills';
import type { AccessibilitySettings } from '../../hooks/useAccessibilitySettings';
import type { MusicTrackKey } from '../../hooks/useSoundEngine';
import type { EquipmentSlot, HudSnapshot, SkillId } from '../../types/game';
import { AccessibilityMenu } from './AccessibilityMenu';
import { MusicMenu } from './MusicMenu';

interface HudBarProps {
  hud: HudSnapshot;
  muted: boolean;
  musicOn: boolean;
  currentTrack: MusicTrackKey;
  accessibility: AccessibilitySettings;
  prefersReducedMotion: boolean;
  onChangeShakeIntensity: (value: number) => void;
  onToggleReduceFlashes: () => void;
  onToggleReduceMotion: () => void;
  onCycleTouchMode: () => void;
  onReturnToTitle: () => void;
  onOpenArmory: () => void;
  onToggleEquip: (skillId: SkillId) => void;
  onOpenAchievements: () => void;
  onSelectLevel: (idx: number) => void;
  onToggleMute: () => void;
  onToggleMusic: () => void;
  onSelectTrack: (trackKey: MusicTrackKey) => void;
  onRestart: () => void;
}

function GearSlotIcon({ slot, className = 'w-3.5 h-3.5' }: { slot: EquipmentSlot; className?: string }) {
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

function formatTime(sec: number): string {
  const total = Math.max(0, Math.floor(sec));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function HudBar({
  hud,
  muted,
  musicOn,
  currentTrack,
  accessibility,
  prefersReducedMotion,
  onChangeShakeIntensity,
  onToggleReduceFlashes,
  onToggleReduceMotion,
  onCycleTouchMode,
  onReturnToTitle,
  onOpenArmory,
  onToggleEquip,
  onOpenAchievements,
  onSelectLevel,
  onToggleMute,
  onToggleMusic,
  onSelectTrack,
  onRestart,
}: HudBarProps) {
  // Delayed 300ms trailing "ghost" health bar for crisp damage feedback
  const healthPct = hud.maxHearts > 0 ? Math.max(0, Math.min(100, (hud.hearts / hud.maxHearts) * 100)) : 0;
  const [ghostHealthPct, setGhostHealthPct] = useState(healthPct);

  useEffect(() => {
    if (healthPct >= ghostHealthPct) {
      setGhostHealthPct(healthPct);
      return;
    }
    const timer = window.setTimeout(() => setGhostHealthPct(healthPct), 300);
    return () => window.clearTimeout(timer);
  }, [healthPct, ghostHealthPct]);

  const hasUnlockableSkill = SKILL_TREE_NODES.some(
    (node) => !hud.unlockedSkills.includes(node.id) && hud.availableSkillPoints >= node.cost
  );

  return (
    <header className="pointer-events-none w-full flex flex-wrap lg:flex-nowrap items-start justify-between gap-2 sm:gap-3">
      {/* ZONE 1 (Top-Left): Vitals, Dash & Chamber Identity */}
      <div className="pointer-events-auto flex items-center gap-3 bg-[#0c101c]/88 backdrop-blur-xl border border-slate-700/65 border-t-slate-500/35 rounded-2xl px-3 py-2 shadow-[0_14px_38px_rgba(0,0,0,0.65)]">
        <button
          type="button"
          onClick={onReturnToTitle}
          title="Return to Title Screen"
          className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-300 via-amber-500 to-orange-700 flex items-center justify-center shadow-[0_0_16px_rgba(245,184,65,0.35)] border border-amber-200/50 hover:brightness-110 transition-all cursor-pointer shrink-0"
        >
          <Flame className="w-5 h-5 text-slate-950 fill-slate-950/20" />
        </button>

        {/* Hearts + Trailing Ghost Bar + Shield */}
        <div className="flex flex-col min-w-[96px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold text-amber-200/90 truncate max-w-[120px] sm:max-w-[155px]">
              {hud.levelName}
            </span>
          </div>
          <div className="flex items-center gap-1 mt-1">
            {Array.from({ length: hud.maxHearts }).map((_, i) => {
              const active = i < hud.hearts;
              return (
                <Heart
                  key={i}
                  className={`w-3.5 h-3.5 transition-all duration-200 ${
                    active
                      ? 'text-rose-500 fill-rose-500 drop-shadow-[0_0_6px_rgba(244,63,94,0.65)]'
                      : 'text-slate-700 fill-slate-800/60 scale-90'
                  }`}
                />
              );
            })}
            {hud.shieldEquipped && (
              <span
                title={hud.shieldActive ? 'Silver Shield Active (Blocks next hit)' : 'Silver Shield Shattered'}
                className="inline-flex items-center ml-0.5"
              >
                <Shield
                  className={`w-3.5 h-3.5 transition-all duration-200 ${
                    hud.shieldActive
                      ? 'text-sky-200 fill-sky-400/75 drop-shadow-[0_0_8px_rgba(56,189,248,0.85)]'
                      : 'text-slate-600 scale-90 opacity-60'
                  }`}
                />
              </span>
            )}
          </div>
          {/* Trailing Ghost Health Strip */}
          <div className="relative w-full h-1 mt-1 bg-slate-900 rounded-full overflow-hidden">
            <div
              className="absolute inset-y-0 left-0 bg-amber-300/80 transition-[width] duration-300 ease-out"
              style={{ width: `${ghostHealthPct}%` }}
            />
            <div
              className="absolute inset-y-0 left-0 bg-gradient-to-r from-rose-500 to-rose-400 transition-[width] duration-100"
              style={{ width: `${healthPct}%` }}
            />
          </div>
        </div>

        <div className="h-8 w-px bg-slate-700/60" />

        {/* Dash Meter */}
        <div className="flex flex-col min-w-[76px] sm:min-w-[84px]">
          <div className="flex justify-between w-full text-[9px] uppercase tracking-widest text-slate-400 font-semibold">
            <span>{hud.maxDashCharges > 1 ? 'Dash ×2' : 'Dash'}</span>
            <span className={hud.dashCharges > 0 ? 'text-cyan-300' : 'text-slate-400'}>
              {hud.maxDashCharges > 1
                ? `${hud.dashCharges}/${hud.maxDashCharges}`
                : hud.dashCooldown <= 0
                  ? 'READY'
                  : `${hud.dashCooldown.toFixed(1)}s`}
            </span>
          </div>
          <div className="w-full flex items-center gap-1 mt-1.5">
            {Array.from({ length: hud.maxDashCharges }).map((_, idx) => {
              const fillPct =
                idx < hud.dashCharges
                  ? 100
                  : idx === hud.dashCharges
                    ? Math.round(hud.dashRatio * 100)
                    : 0;
              return (
                <div
                  key={idx}
                  className="flex-1 h-2 bg-slate-900 rounded-full overflow-hidden border border-slate-700/80"
                >
                  <div
                    className={`h-full transition-all duration-75 shadow-[0_0_8px_rgba(56,189,248,0.6)] ${
                      idx === 1
                        ? 'bg-gradient-to-r from-violet-400 via-fuchsia-400 to-sky-400'
                        : 'bg-gradient-to-r from-cyan-400 via-sky-400 to-violet-500'
                    }`}
                    style={{ width: `${fillPct}%` }}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ZONE 2 (Top-Center): Mission Objective Telemetry */}
      <div className="pointer-events-auto order-3 lg:order-2 mx-auto flex items-center gap-3 sm:gap-4 bg-[#0c101c]/88 backdrop-blur-xl border border-slate-700/65 border-t-slate-500/35 rounded-2xl px-3.5 py-2 shadow-[0_14px_38px_rgba(0,0,0,0.65)]">
        {/* Sealed Dragons */}
        <div className="flex flex-col items-center">
          <span className="text-[9px] uppercase tracking-widest text-slate-400 font-semibold">Sealed</span>
          <div className="flex items-center gap-1 text-xs sm:text-sm font-bold text-emerald-400 mt-0.5 tabular-nums">
            <Shield className="w-3.5 h-3.5 text-emerald-400/80" />
            <span>
              {hud.trappedCount}/{hud.totalDragons}
            </span>
          </div>
        </div>

        <div className="h-6 w-px bg-slate-700/60" />

        {/* Reachable Area */}
        <div className="flex flex-col items-center min-w-[60px]">
          <span className="text-[9px] uppercase tracking-widest text-slate-400 font-semibold">Area</span>
          <div className="text-xs sm:text-sm font-bold text-amber-300 mt-0.5 tabular-nums">
            {hud.reachableArea} <span className="text-[10px] font-medium text-amber-300/70">tiles</span>
          </div>
        </div>

        <div className="h-6 w-px bg-slate-700/60" />

        {/* Timer vs 3★ Par */}
        <div className="flex flex-col items-center min-w-[74px]">
          <span className="text-[9px] uppercase tracking-widest text-slate-400 font-semibold">
            Time <span className="text-amber-300/70">/ {formatTime(hud.parTime)}</span>
          </span>
          <div
            className={`flex items-center gap-1 text-xs sm:text-sm font-bold font-mono mt-0.5 tabular-nums ${
              hud.levelTime <= hud.parTime ? 'text-emerald-300' : 'text-amber-300'
            }`}
          >
            <Clock className="w-3 h-3 opacity-75" />
            {formatTime(hud.levelTime)}
          </div>
        </div>

        {/* Quick Chamber Switcher (Wide Screens) */}
        <div className="hidden 2xl:flex items-center gap-1 pl-2 border-l border-slate-700/60">
          {LEVELS.map((lvl, idx) => {
            if (lvl.isSecret && !hud.secretUnlocked) return null;
            const isLocked = !lvl.isSecret && idx > 0 && !hud.completedLevels.includes(idx - 1);
            const isCurrent = idx === hud.levelIndex;
            const isDone = hud.completedLevels.includes(idx);
            const stars = hud.levelStars[idx] || 0;
            return (
              <button
                type="button"
                key={lvl.id}
                disabled={isLocked}
                onClick={() => {
                  if (!isLocked) onSelectLevel(idx);
                }}
                title={
                  isLocked
                    ? `Seal Chamber ${idx} to unlock ${lvl.name}`
                    : stars > 0
                      ? `${lvl.name} (${'★'.repeat(stars)})`
                      : lvl.name
                }
                className={`px-2 py-1 rounded-lg text-xs font-bold transition-all ${
                  isLocked
                    ? 'bg-slate-900/70 text-slate-600 border border-slate-800/80 cursor-not-allowed'
                    : isCurrent
                      ? 'bg-gradient-to-b from-amber-300 to-amber-500 text-slate-950 shadow cursor-pointer'
                      : lvl.isSecret
                        ? 'bg-teal-900/60 text-amber-300 border border-amber-400/50 hover:bg-teal-800/70 cursor-pointer'
                        : isDone
                          ? 'bg-emerald-900/50 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-800/60 cursor-pointer'
                          : 'bg-slate-800/70 text-slate-300 hover:bg-slate-700 cursor-pointer'
                }`}
              >
                {isLocked ? '🔒' : lvl.isSecret ? (isDone ? '★✓' : '★') : isDone ? `${lvl.id}✓` : lvl.id}
              </button>
            );
          })}
        </div>
      </div>

      {/* ZONE 3 (Top-Right): Armory Relics & Compact Utility Dock */}
      <div className="pointer-events-auto order-2 lg:order-3 flex items-center gap-1.5 bg-[#0c101c]/88 backdrop-blur-xl border border-slate-700/65 border-t-slate-500/35 rounded-2xl px-2.5 py-2 shadow-[0_14px_38px_rgba(0,0,0,0.65)]">
        {/* Quick-Toggle Relic Slots (Desktop/Tablet) */}
        <div className="hidden xl:flex items-center gap-1 pr-1.5 border-r border-slate-700/60">
          {SKILL_TREE_NODES.map((node) => {
            const unlocked = hud.unlockedSkills.includes(node.id);
            const equipped = hud.equippedGear[node.slot] === node.id;
            return (
              <button
                type="button"
                key={node.id}
                onClick={() => {
                  if (unlocked) onToggleEquip(node.id);
                  else onOpenArmory();
                }}
                title={
                  unlocked
                    ? `${node.name} (${equipped ? 'Equipped — click to unequip' : 'Unequipped — click to equip'}): ${node.tagline}`
                    : `${node.name} (Locked — ${node.cost}★ in Armory)`
                }
                className={`relative p-1.5 rounded-lg border transition-all cursor-pointer ${
                  !unlocked
                    ? 'bg-slate-900/75 border-slate-800 text-slate-600 hover:border-slate-600 hover:text-slate-400'
                    : equipped
                      ? 'bg-sky-500/20 border-sky-300/70 text-sky-100 shadow-[0_0_10px_rgba(125,211,252,0.3)]'
                      : 'bg-slate-800/80 border-slate-700/80 text-slate-400 hover:text-slate-200 hover:border-slate-500'
                }`}
              >
                <GearSlotIcon slot={node.slot} className="w-3.5 h-3.5" />
                {!unlocked && (
                  <Lock className="w-2 h-2 absolute -bottom-0.5 -right-0.5 text-slate-500 bg-[#0c101c] rounded-full" />
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onOpenArmory}
          title="Armory & Skill Tree (I)"
          className="relative flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-800/85 border border-sky-400/45 text-xs font-semibold text-sky-200 hover:bg-sky-400/15 hover:border-sky-300/75 transition-colors cursor-pointer"
        >
          <Swords className="w-3.5 h-3.5 text-sky-300" />
          <span className="hidden sm:inline">Armory</span>
          {hasUnlockableSkill && (
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.9)] animate-pulse" />
          )}
        </button>

        <MusicMenu
          muted={muted}
          musicOn={musicOn}
          currentTrack={currentTrack}
          onToggleMusic={onToggleMusic}
          onSelectTrack={onSelectTrack}
        />

        <AccessibilityMenu
          settings={accessibility}
          prefersReducedMotion={prefersReducedMotion}
          onChangeShakeIntensity={onChangeShakeIntensity}
          onToggleReduceFlashes={onToggleReduceFlashes}
          onToggleReduceMotion={onToggleReduceMotion}
          onCycleTouchMode={onCycleTouchMode}
        />

        <button
          type="button"
          onClick={onToggleMute}
          title={muted ? 'Unmute All Audio' : 'Mute All Audio'}
          className="p-2 rounded-xl bg-slate-800/85 border border-slate-700/80 text-slate-200 hover:bg-slate-700 transition-colors cursor-pointer"
        >
          {muted ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5 text-emerald-400" />}
        </button>

        <button
          type="button"
          onClick={onOpenAchievements}
          title="View Achievements"
          className="p-2 rounded-xl bg-slate-800/85 border border-amber-400/35 text-amber-300 hover:bg-amber-400/15 transition-colors cursor-pointer"
        >
          <Award className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={onRestart}
          title="Restart Chamber (R)"
          className="p-2 rounded-xl bg-slate-800/85 border border-slate-700/80 text-slate-200 hover:bg-slate-700 hover:border-slate-500 transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={onReturnToTitle}
          title="Back to Title Screen"
          className="p-2 rounded-xl bg-slate-800/85 border border-amber-400/40 text-amber-200 hover:bg-amber-400/15 hover:border-amber-400/70 transition-colors cursor-pointer"
        >
          <Home className="w-3.5 h-3.5" />
        </button>
      </div>
    </header>
  );
}
