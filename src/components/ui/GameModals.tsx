import { useRef } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import {
  Award,
  Crown,
  Eye,
  Flame,
  Home,
  Lock,
  Palette,
  Play,
  RotateCcw,
  Skull,
  Snowflake,
  Sparkles,
  Star,
  Swords,
  Target,
  Trophy,
  User,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { ACHIEVEMENTS } from '../../data/achievements';
import { LEVELS } from '../../data/levels';
import { KNIGHT_SKINS, PLAYER_HEROES, type HeroId } from '../../data/playerProfiles';
import { SKILL_TREE_NODES } from '../../data/skills';
import type { AccessibilitySettings } from '../../hooks/useAccessibilitySettings';
import type { PlayerProfile } from '../../hooks/usePlayerProfile';
import type { HudSnapshot } from '../../types/game';
import { AccessibilityMenu } from './AccessibilityMenu';

interface GameModalsProps {
  hud: HudSnapshot;
  muted: boolean;
  playerProfile: PlayerProfile;
  accessibility: AccessibilitySettings;
  prefersReducedMotion: boolean;
  onChangePlayerName: (name: string) => void;
  onSelectHero: (heroId: HeroId) => void;
  onOpenPlayerInspect: () => void;
  onChangeShakeIntensity: (value: number) => void;
  onToggleReduceFlashes: () => void;
  onToggleReduceMotion: () => void;
  onCycleTouchMode: () => void;
  onToggleMute: () => void;
  onReturnToTitle: () => void;
  onOpenArmory: () => void;
  onOpenAchievements: () => void;
  onPreviewLevel: (idx: number) => void;
  onStart: () => void;
  onSelectLevel: (idx: number) => void;
  onNextLevel: () => void;
  onRetry: () => void;
  onPlayAgain: () => void;
}

function formatTime(sec: number): string {
  const total = Math.max(0, Math.floor(sec));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function GameModals({
  hud,
  muted,
  playerProfile,
  accessibility,
  prefersReducedMotion,
  onChangePlayerName,
  onSelectHero,
  onOpenPlayerInspect,
  onChangeShakeIntensity,
  onToggleReduceFlashes,
  onToggleReduceMotion,
  onCycleTouchMode,
  onToggleMute,
  onReturnToTitle,
  onOpenArmory,
  onOpenAchievements,
  onPreviewLevel,
  onStart,
  onSelectLevel,
  onNextLevel,
  onRetry,
  onPlayAgain,
}: GameModalsProps) {
  const modalCardRef = useRef<HTMLDivElement>(null);
  const titleLeftRef = useRef<HTMLDivElement>(null);
  const titleRightRef = useRef<HTMLDivElement>(null);
  const toastRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (accessibility.reduceMotion) return;
      if (hud.phase === 'start') {
        const tl = gsap.timeline({ defaults: { duration: 0.65, ease: 'power3.out' } });
        if (titleLeftRef.current) {
          tl.fromTo(titleLeftRef.current, { opacity: 0, x: -32 }, { opacity: 1, x: 0 }, 0);
        }
        if (titleRightRef.current) {
          tl.fromTo(titleRightRef.current, { opacity: 0, x: 32 }, { opacity: 1, x: 0 }, 0.1);
        }
      } else if (hud.phase !== 'playing' && modalCardRef.current) {
        gsap.fromTo(
          modalCardRef.current,
          { opacity: 0, y: 26, scale: 0.94 },
          { opacity: 1, y: 0, scale: 1, duration: 0.45, ease: 'back.out(1.4)' }
        );
      }
    },
    { dependencies: [hud.phase, accessibility.reduceMotion] }
  );

  useGSAP(
    () => {
      if (hud.toast && toastRef.current && !accessibility.reduceMotion) {
        gsap.fromTo(
          toastRef.current,
          { opacity: 0, y: -12, scale: 0.92 },
          { opacity: 1, y: 0, scale: 1, duration: 0.25, ease: 'power3.out' }
        );
      }
    },
    { dependencies: [hud.toastKey, hud.toast, accessibility.reduceMotion] }
  );

  const selectedLevel = LEVELS[hud.levelIndex];
  const nextLevel = LEVELS[hud.levelIndex + 1];
  const coreLevels = LEVELS.filter((l) => !l.isSecret);
  const totalStars = coreLevels.reduce((sum, _, idx) => sum + (hud.levelStars[idx] || 0), 0);
  const totalBest = coreLevels.reduce((sum, _, idx) => sum + (hud.bestTimes[idx] || 0), 0);
  const equippedCount = Object.values(hud.equippedGear).filter(Boolean).length;
  const hasUnlockableSkill = SKILL_TREE_NODES.some(
    (node) => !hud.unlockedSkills.includes(node.id) && hud.availableSkillPoints >= node.cost
  );

  return (
    <>
      {/* Floating Toast (placed cleanly below the 3-zone top HUD so it never overlaps buttons) */}
      {hud.toast && (
        <div
          ref={toastRef}
          className="pointer-events-none fixed top-28 lg:top-20 left-1/2 -translate-x-1/2 z-50 bg-[#101524]/95 backdrop-blur-md border border-amber-400/55 text-amber-200 text-xs sm:text-sm font-semibold px-4 py-1.5 rounded-full shadow-[0_8px_28px_rgba(0,0,0,0.65)] whitespace-nowrap"
        >
          {hud.toast}
        </div>
      )}

      {/* Active Buff Pill (centered beneath mission telemetry) */}
      {hud.phase === 'playing' &&
        (hud.freezeTimer > 0 || hud.speedBoostTimer > 0 || hud.slowTimer > 0 || hud.onIce) && (
          <div
            className={`pointer-events-none fixed top-36 lg:top-28 left-1/2 -translate-x-1/2 z-30 bg-[#0d1220]/95 backdrop-blur-md text-xs font-bold px-3.5 py-1 rounded-full shadow-xl border flex items-center gap-1.5 ${
              hud.freezeTimer > 0
                ? 'border-cyan-400/70 text-cyan-200'
                : hud.speedBoostTimer > 0
                  ? 'border-amber-400/70 text-amber-200'
                  : 'border-sky-400/70 text-sky-200'
            }`}
          >
            {hud.freezeTimer > 0 ? (
              <>
                <Snowflake className="w-3.5 h-3.5 text-cyan-300" /> FROZEN {hud.freezeTimer.toFixed(1)}s
              </>
            ) : hud.speedBoostTimer > 0 ? (
              <>
                <Zap className="w-3.5 h-3.5 text-amber-300" />{' '}
                {Number.isFinite(hud.speedBoostTimer)
                  ? `HASTE ${hud.speedBoostTimer.toFixed(1)}s`
                  : 'HASTE ∞'}
              </>
            ) : hud.slowTimer > 0 ? (
              <>
                <Snowflake className="w-3.5 h-3.5 text-sky-300" /> CHILLED {hud.slowTimer.toFixed(1)}s
              </>
            ) : (
              <>
                <Snowflake className="w-3.5 h-3.5 text-sky-300" /> SLIPPERY ICE
              </>
            )}
          </div>
        )}

      {/* AAA FULL-VIEWPORT CINEMATIC TITLE SCREEN */}
      {hud.phase === 'start' && (
        <div className="fixed inset-0 z-40 pointer-events-none flex flex-col justify-between bg-gradient-to-r from-[#070912]/90 via-[#080a14]/45 to-[#070912]/88 p-4 sm:p-8 overflow-y-auto">
          {/* Top Studio & Mastery Bar */}
          <div className="pointer-events-auto flex items-center justify-between gap-3 max-w-7xl w-full mx-auto">
            <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-[#0e1322]/85 backdrop-blur-md border border-slate-700/70">
              <Flame className="w-4 h-4 text-amber-400" />
              <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-slate-200">
                Dragon Trap <span className="text-amber-300">Edition III</span>
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onOpenArmory}
                className="relative inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#0e1322]/85 backdrop-blur-md border border-sky-400/45 hover:border-sky-300/80 hover:bg-sky-500/12 text-xs transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70 cursor-pointer"
              >
                <Swords className="w-3.5 h-3.5 text-sky-300" />
                <span className="font-bold text-slate-100">
                  Armory <span className="text-sky-300">({equippedCount}/4)</span>
                </span>
                {hasUnlockableSkill && (
                  <span className="w-2 h-2 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.9)] animate-pulse" />
                )}
              </button>
              <button
                type="button"
                onClick={onOpenAchievements}
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#0e1322]/85 backdrop-blur-md border border-violet-400/40 hover:border-amber-400/70 hover:bg-violet-500/12 text-xs transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 cursor-pointer"
              >
                <Award className="w-3.5 h-3.5 text-violet-300" />
                <span className="font-bold text-slate-100">
                  {hud.unlockedAchievements.length} / {ACHIEVEMENTS.length}
                </span>
              </button>
              <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-[#0e1322]/85 backdrop-blur-md border border-amber-400/35 text-xs">
                <Trophy className="w-3.5 h-3.5 text-amber-400" />
                <span className="font-bold text-amber-200">
                  {totalStars} / {coreLevels.length * 3} ★
                </span>
                {totalBest > 0 && (
                  <>
                    <span className="text-slate-600">|</span>
                    <span className="font-mono text-emerald-300 font-semibold">{formatTime(totalBest)}</span>
                  </>
                )}
              </div>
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
                title={muted ? 'Unmute Audio' : 'Mute Audio'}
                aria-label={muted ? 'Unmute Audio' : 'Mute Audio'}
                className="p-2 rounded-full bg-[#0e1322]/85 backdrop-blur-md border border-slate-700/80 text-slate-200 hover:border-amber-400/60 transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 cursor-pointer"
              >
                {muted ? (
                  <VolumeX className="w-4 h-4 text-rose-400" />
                ) : (
                  <Volume2 className="w-4 h-4 text-emerald-400" />
                )}
              </button>
            </div>
          </div>

          {/* Center Asymmetric AAA Hero Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center max-w-7xl w-full mx-auto my-auto py-4">
            {/* Left Hero Column */}
            <div ref={titleLeftRef} className="pointer-events-auto lg:col-span-6 flex flex-col items-start text-left">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-500/20 border border-violet-400/40 text-[10px] font-bold uppercase tracking-[0.24em] text-violet-200 mb-3">
                3D Isometric Puzzle Action
              </div>

              <h1 className="font-fantasy text-5xl sm:text-6xl xl:text-7xl font-extrabold leading-[0.95] tracking-wider bg-gradient-to-b from-amber-100 via-amber-300 to-orange-500 bg-clip-text text-transparent drop-shadow-[0_8px_32px_rgba(245,158,11,0.35)]">
                DRAGON
                <br />
                TRAP
              </h1>

              <div className="h-1 w-28 rounded-full bg-gradient-to-r from-amber-400 via-orange-500 to-violet-500 my-3.5" />

              <p className="text-sm sm:text-base text-slate-200/90 max-w-md leading-relaxed mb-3.5 drop-shadow">
                Outmaneuver elemental dragons across 5 handcrafted chambers and beat the clock for{' '}
                <span className="text-amber-300 font-semibold">3-Star Mastery</span>.
              </p>

              {/* Main Objective Callout */}
              <div className="w-full max-w-md bg-gradient-to-br from-amber-500/14 via-[#101626]/92 to-[#0b0f1b]/90 backdrop-blur-xl border border-amber-400/45 border-t-amber-300/60 rounded-2xl px-4 py-3 mb-4 shadow-[0_14px_36px_rgba(0,0,0,0.55)]">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-300 flex items-center gap-1.5">
                    <Target className="w-3.5 h-3.5 text-amber-300" />
                    How to Win
                  </span>
                  <span className="text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full bg-amber-400/15 border border-amber-400/35 text-amber-200">
                    1×1 Seal · Multi-Trap
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-slate-200/95">
                  Shove and pull rune-carved monoliths in chains of three to{' '}
                  <strong className="text-amber-200 font-semibold">cage each dragon in a 1×1 cell</strong> with no
                  escape. In later vaults,{' '}
                  <strong className="text-amber-200 font-semibold">corral multiple dragons</strong>—alone or
                  together—until every beast is immobilized.
                </p>
              </div>

              {/* Champion Profile & Name Box (Leaderboards / Multiplayer) */}
              <div className="w-full max-w-md bg-[#0b0f1b]/88 backdrop-blur-xl border border-slate-700/75 border-t-slate-500/40 rounded-2xl p-3.5 mb-5 shadow-[0_16px_44px_rgba(0,0,0,0.65)]">
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-300 flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-amber-300" />
                    Champion Profile
                  </span>
                  <span className="text-[10px] font-medium text-slate-400">
                    Leaderboards &amp; Co-op Ready
                  </span>
                </div>

                {/* Leaderboard & Multiplayer Name Input */}
                <div className="mb-2.5">
                  <input
                    type="text"
                    maxLength={18}
                    value={playerProfile.name}
                    onChange={(e) => onChangePlayerName(e.target.value)}
                    placeholder="Enter Knight Name (Leaderboards / Co-op)..."
                    aria-label="Player Name for Leaderboards and Multiplayer"
                    className="w-full px-3 py-2 rounded-xl bg-[#080c16] border border-slate-700/85 focus:border-amber-400/80 focus:ring-2 focus:ring-amber-400/20 focus:outline-none text-xs sm:text-sm font-semibold text-white placeholder:text-slate-500 transition-all"
                  />
                </div>

                {/* Compact Hero Selector Row */}
                <div className="grid grid-cols-3 gap-1.5 mb-2">
                  {PLAYER_HEROES.map((hero) => {
                    const selected = playerProfile.heroId === hero.id;
                    return (
                      <button
                        type="button"
                        key={hero.id}
                        onClick={() => {
                          if (hero.available) onSelectHero(hero.id);
                          else onOpenPlayerInspect();
                        }}
                        title={hero.available ? hero.tagline : `${hero.name} — Coming Soon`}
                        className={`px-2 py-1.5 rounded-xl border text-left transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 cursor-pointer ${
                          selected
                            ? 'bg-amber-500/18 border-amber-400/75 text-amber-100'
                            : 'bg-slate-900/65 border-slate-800 text-slate-400 hover:border-slate-600'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: hero.accent }}
                          />
                          {!hero.available && <Lock className="w-2.5 h-2.5 text-slate-500 shrink-0" />}
                        </div>
                        <div className="text-[10px] font-bold truncate mt-1">
                          {hero.name.split(' ')[0]}
                        </div>
                        <div className="text-[9px] text-slate-400 truncate">
                          {hero.available ? 'Active' : 'Soon'}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Active Skin Summary */}
                <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1.5 border-t border-slate-800/90">
                  <span className="inline-flex items-center gap-1">
                    <Palette className="w-3 h-3 text-amber-300/80" />
                    Skin:{' '}
                    <strong className="text-slate-200">
                      {KNIGHT_SKINS.find((s) => s.id === playerProfile.skinId)?.name ?? 'Ironbound Classic'}
                    </strong>
                  </span>
                  <span className="text-slate-400">
                    +{KNIGHT_SKINS.length - 1} coming soon
                  </span>
                </div>
              </div>

              {/* Primary CTA */}
              <div className="flex flex-wrap items-center gap-3 mb-2">
                <button
                  type="button"
                  onClick={onStart}
                  className="btn-fantasy group inline-flex items-center gap-2.5 rounded-2xl px-8 py-4 text-base sm:text-lg tracking-wider uppercase transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 cursor-pointer shadow-[0_0_35px_rgba(245,184,65,0.45)]"
                >
                  <Play className="w-5 h-5 fill-slate-950 transition-transform group-hover:scale-110" />
                  <span>{selectedLevel.isSecret ? 'Enter Secret Vault' : `Enter Chamber ${selectedLevel.id}`}</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenPlayerInspect}
                  className="group inline-flex items-center gap-2 rounded-2xl px-5 py-4 text-xs sm:text-sm font-bold uppercase tracking-wider bg-[#0e1322]/90 border border-slate-600/80 text-slate-100 hover:border-amber-400/75 hover:bg-amber-500/12 hover:text-amber-200 transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 cursor-pointer"
                >
                  <Eye className="w-4 h-4 text-amber-300 transition-transform group-hover:scale-110" />
                  <span>Inspect 3D &amp; Skins</span>
                </button>
              </div>
            </div>

            {/* Right Chamber Atlas Panel */}
            <div
              ref={titleRightRef}
              className="pointer-events-auto lg:col-span-5 lg:col-start-8 bg-[#0b0f1b]/86 backdrop-blur-xl border border-slate-700/70 border-t-slate-500/40 rounded-3xl p-4 sm:p-5 shadow-[0_24px_70px_rgba(0,0,0,0.75)]"
            >
              <div className="flex items-center justify-between mb-3 px-1">
                <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-300">
                  Chamber Atlas
                </span>
                <span className="text-[11px] text-amber-300/90 font-medium">Live 3D Preview</span>
              </div>

              <div className="flex flex-col gap-2">
                {LEVELS.map((lvl, idx) => {
                  const lockedSecret = Boolean(lvl.isSecret && !hud.secretUnlocked);
                  const lockedCore = Boolean(!lvl.isSecret && idx > 0 && !hud.completedLevels.includes(idx - 1));
                  const stars = hud.levelStars[idx] || 0;
                  const best = hud.bestTimes[idx];
                  const isCurrent = idx === hud.levelIndex;
                  const chamberTitle = lvl.name.split(':')[1]?.trim() ?? lvl.name;

                  if (lockedCore) {
                    return (
                      <div
                        key={lvl.id}
                        className="flex items-center justify-between gap-3 p-3 rounded-2xl border border-slate-800/80 bg-[#0c101c]/65 text-left opacity-65"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-slate-800/80 border border-slate-700/70 text-slate-400 shrink-0">
                            <Lock className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs sm:text-sm font-bold text-slate-400 truncate">
                              {chamberTitle}
                            </div>
                            <div className="text-[10px] text-slate-500 truncate">
                              Seal Chamber {idx} to unlock
                            </div>
                          </div>
                        </div>
                        <span className="text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 rounded bg-slate-800/80 border border-slate-700/70 text-slate-400 shrink-0">
                          Locked
                        </span>
                      </div>
                    );
                  }

                  if (lockedSecret) {
                    if (import.meta.env.DEV) {
                      return (
                        <button
                          key={lvl.id}
                          onClick={() => onSelectLevel(idx)}
                          className="flex items-center justify-between gap-3 p-3 rounded-2xl border border-dashed border-amber-400/55 bg-amber-500/10 hover:bg-amber-500/20 text-left transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-amber-500/20 border border-amber-400/50 text-amber-300 shrink-0">
                              <Sparkles className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs sm:text-sm font-bold text-amber-200 truncate">
                                Secret: The Grand Courtyard
                              </div>
                              <div className="text-[10px] text-amber-300/80 truncate">
                                Click to launch Secret Chamber directly (Local Dev only)
                              </div>
                            </div>
                          </div>
                          <span className="text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 rounded bg-amber-400/20 border border-amber-400/50 text-amber-200 shrink-0">
                            Dev Test
                          </span>
                        </button>
                      );
                    }
                    return (
                      <div
                        key={lvl.id}
                        className="flex items-center justify-between gap-3 p-3 rounded-2xl border border-dashed border-amber-400/35 bg-[#0d1220]/70 text-left opacity-85"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-amber-500/10 border border-amber-400/30 text-amber-300/80 shrink-0">
                            <Lock className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs sm:text-sm font-bold text-amber-200/80 truncate">
                              ??? — Secret Chamber
                            </div>
                            <div className="text-[10px] text-slate-400 truncate">
                              Trap Chamber 1&apos;s Dragon in 15s or under to unlock
                            </div>
                          </div>
                        </div>
                        <span className="text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 rounded bg-amber-400/10 border border-amber-400/30 text-amber-300 shrink-0">
                          15s Trial
                        </span>
                      </div>
                    );
                  }

                  return (
                    <button
                      key={lvl.id}
                      onClick={() => onPreviewLevel(idx)}
                      className={`group relative flex items-center justify-between gap-3 p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                        isCurrent
                          ? 'bg-gradient-to-r from-amber-500/20 via-amber-500/10 to-transparent border-amber-400/80 shadow-[0_0_20px_rgba(245,184,65,0.18)]'
                          : lvl.isSecret
                            ? 'bg-gradient-to-r from-teal-900/35 to-[#101626]/85 border-amber-400/45 hover:border-amber-300'
                            : 'bg-[#101626]/80 border-slate-800/90 hover:border-slate-600'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="w-9 h-9 rounded-xl flex items-center justify-center font-fantasy font-extrabold text-sm shrink-0 border"
                          style={{
                            backgroundColor: `${lvl.theme.pillarA}44`,
                            borderColor: isCurrent ? '#fbbf24' : `${lvl.theme.runeHex}55`,
                            color: isCurrent ? '#fde047' : '#e2e8f0',
                          }}
                        >
                          {lvl.isSecret ? '★' : lvl.id}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`text-xs sm:text-sm font-bold truncate ${
                                isCurrent ? 'text-amber-200' : 'text-slate-100'
                              }`}
                            >
                              {chamberTitle}
                            </span>
                            {lvl.isSecret && (
                              <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-400/20 border border-amber-400/50 text-amber-200">
                                Secret
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-slate-400 truncate">{lvl.subtitle}</div>
                        </div>
                      </div>

                      <div className="flex flex-col items-end shrink-0">
                        <div className="flex items-center gap-0.5">
                          {[0, 1, 2].map((s) => (
                            <Star
                              key={s}
                              className={`w-3 h-3 ${
                                s < stars ? 'text-amber-400 fill-amber-400' : 'text-slate-700'
                              }`}
                            />
                          ))}
                        </div>
                        <span className="text-[10px] font-mono text-slate-400 mt-1">
                          {best !== undefined ? (
                            <span className="text-emerald-300 font-semibold">{formatTime(best)}</span>
                          ) : (
                            `Par ${formatTime(lvl.parTime)}`
                          )}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Bottom Controls Ribbon */}
          <div className="pointer-events-auto hidden md:flex items-center justify-center gap-5 text-xs text-slate-300/90 bg-[#0b0f1b]/82 backdrop-blur-md border border-slate-700/60 rounded-2xl px-5 py-2.5 max-w-3xl mx-auto">
            <span className="flex items-center gap-1.5">
              <span className="key-badge">WASD</span> Move
            </span>
            <span className="flex items-center gap-1.5">
              <span className="key-badge">L-Click / F</span> Chain Push (×3)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="key-badge">Hold R-Click + WASD</span> Drag / Pull Block
            </span>
            <span className="flex items-center gap-1.5">
              <span className="key-badge">Space</span> Dash &amp; Shove
            </span>
            <span className="flex items-center gap-1.5">
              <span className="key-badge">R</span> Reset
            </span>
          </div>
        </div>
      )}

      {/* LEVEL COMPLETE OVERLAY */}
      {hud.phase === 'level_complete' && (
        <div className="fixed inset-0 z-40 bg-slate-950/78 backdrop-blur-md flex items-center justify-center p-4">
          <div
            ref={modalCardRef}
            className="bg-gradient-to-b from-[#172230] to-[#0f1420] border border-emerald-400/45 rounded-3xl max-w-md w-full p-6 text-center shadow-[0_24px_70px_rgba(0,0,0,0.85)]"
          >
            <div className="w-12 h-12 mx-auto mb-3 rounded-2xl bg-emerald-500/20 border border-emerald-400/50 flex items-center justify-center">
              <Sparkles className="w-6 h-6 text-emerald-300" />
            </div>
            <h2 className="font-fantasy text-2xl font-extrabold text-emerald-300 mb-1.5 tracking-wide">
              CHAMBER SECURED!
            </h2>
            {hud.isNewBestTime && (
              <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/60 text-amber-200 text-[10px] font-bold uppercase tracking-widest mb-2">
                ⚡ New Personal Best Time!
              </div>
            )}
            <div className="flex items-center justify-center gap-1.5 mb-3">
              {[0, 1, 2].map((s) => (
                <Star
                  key={s}
                  className={`w-7 h-7 ${
                    s < hud.earnedStars
                      ? 'text-amber-400 fill-amber-400 drop-shadow-[0_0_10px_rgba(251,191,36,0.65)]'
                      : 'text-slate-700'
                  }`}
                />
              ))}
            </div>
            <div className="grid grid-cols-3 gap-2 bg-[#0b0f1a] border border-slate-700/80 rounded-xl p-2.5 mb-4 text-xs">
              <div>
                <div className="text-[10px] uppercase text-slate-400">Time (Par {formatTime(hud.parTime)})</div>
                <div className="font-mono font-bold text-amber-200">{formatTime(hud.levelTime)}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase text-slate-400">Best</div>
                <div className="font-mono font-bold text-emerald-300">
                  {hud.bestTime !== null ? formatTime(hud.bestTime) : formatTime(hud.levelTime)}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase text-slate-400">Moves</div>
                <div className="font-bold text-slate-100">{hud.pushCount}</div>
              </div>
            </div>
            {nextLevel && (
              <p className="text-slate-300 text-xs sm:text-sm mb-5">
                Next up: <strong className="text-amber-300">{nextLevel.name}</strong> — {nextLevel.subtitle}
              </p>
            )}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={onOpenArmory}
                className="relative inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl bg-sky-500/15 border border-sky-400/50 text-sky-200 hover:bg-sky-500/25 text-sm font-semibold w-full sm:w-auto transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70 cursor-pointer"
              >
                <Swords className="w-4 h-4" />
                Armory
                {hasUnlockableSkill && (
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                )}
              </button>
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex items-center justify-center gap-1.5 px-5 py-3 rounded-xl bg-slate-800/90 border border-slate-600/80 text-slate-200 hover:bg-slate-700 text-sm font-semibold w-full sm:w-auto transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Beat Time
              </button>
              <button
                type="button"
                onClick={onNextLevel}
                className="btn-fantasy rounded-xl px-7 py-3 text-sm sm:text-base tracking-wide w-full sm:w-auto transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 cursor-pointer"
              >
                NEXT CHAMBER →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DEFEATED OVERLAY */}
      {hud.phase === 'defeated' && (
        <div className="fixed inset-0 z-40 bg-slate-950/78 backdrop-blur-md flex items-center justify-center p-4">
          <div
            ref={modalCardRef}
            className="bg-gradient-to-b from-[#241621] to-[#11121c] border border-rose-500/45 rounded-3xl max-w-md w-full p-6 text-center shadow-[0_24px_70px_rgba(0,0,0,0.85)]"
          >
            <div className="w-12 h-12 mx-auto mb-3 rounded-2xl bg-rose-500/20 border border-rose-400/50 flex items-center justify-center">
              <Skull className="w-6 h-6 text-rose-400" />
            </div>
            <h2 className="font-fantasy text-2xl font-extrabold text-rose-400 mb-2 tracking-wide">DEFEATED</h2>
            <p className="text-slate-300 text-sm mb-5">
              The dragon caught you off guard! Use <span className="key-badge">Space</span> to dash past danger and
              seal corridors early.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={onReturnToTitle}
                className="inline-flex items-center justify-center gap-1.5 px-5 py-3 rounded-xl bg-slate-800/90 border border-slate-600/80 text-slate-200 hover:bg-slate-700 text-sm font-semibold w-full sm:w-auto transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 cursor-pointer"
              >
                <Home className="w-4 h-4" />
                Title
              </button>
              <button
                type="button"
                onClick={onRetry}
                className="btn-fantasy inline-flex items-center justify-center gap-2 rounded-xl px-8 py-3 text-sm sm:text-base w-full sm:w-auto transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                RETRY CHAMBER
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VICTORY OVERLAY */}
      {hud.phase === 'victory' && (
        <div className="fixed inset-0 z-40 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div
            ref={modalCardRef}
            className="bg-gradient-to-b from-[#231d2e] to-[#101320] border border-amber-400/55 rounded-3xl max-w-md w-full p-6 text-center shadow-[0_24px_80px_rgba(0,0,0,0.9)]"
          >
            <div className="w-14 h-14 mx-auto mb-3 rounded-2xl bg-amber-400/20 border border-amber-300/60 flex items-center justify-center shadow-[0_0_24px_rgba(251,191,36,0.35)]">
              <Crown className="w-7 h-7 text-amber-300" />
            </div>
            <h2 className="font-fantasy text-2xl sm:text-3xl font-extrabold bg-gradient-to-r from-amber-200 to-orange-400 bg-clip-text text-transparent mb-2">
              MASTER TRAPPER!
            </h2>
            <p className="text-slate-300 text-sm mb-3">
              All 5 chambers — from the Stone Courtyard to the Dragonlord&apos;s Citadel — have been sealed in stone!
            </p>
            <div className="inline-flex items-center gap-3 bg-[#0b0f1a] border border-amber-400/35 rounded-xl px-4 py-2 mb-4 text-xs">
              <span className="font-bold text-amber-300">
                ★ {totalStars} / {coreLevels.length * 3} Stars
              </span>
              <span className="text-slate-600">•</span>
              <span className="font-mono font-bold text-emerald-300">Total Best: {formatTime(totalBest)}</span>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 mb-5">
              {LEVELS.map((lvl, idx) => {
                if (lvl.isSecret && !hud.secretUnlocked) return null;
                const stars = hud.levelStars[idx] || 0;
                const best = hud.bestTimes[idx];
                return (
                  <button
                    key={lvl.id}
                    onClick={() => onSelectLevel(idx)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                      lvl.isSecret
                        ? 'bg-teal-900/50 border-amber-400/60 text-amber-200 hover:bg-teal-800/60'
                        : 'bg-emerald-900/40 border-emerald-500/50 text-emerald-300 hover:bg-emerald-800/50'
                    }`}
                  >
                    {lvl.isSecret ? 'Secret' : `Lvl ${lvl.id}`} {stars > 0 ? '★'.repeat(stars) : '✓'}{' '}
                    {best !== undefined ? `(${formatTime(best)})` : ''}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={onPlayAgain}
              className="btn-fantasy rounded-xl px-8 py-3 text-sm sm:text-base w-full sm:w-auto transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 cursor-pointer"
            >
              PLAY AGAIN FROM CHAMBER 1
            </button>
          </div>
        </div>
      )}
    </>
  );
}
