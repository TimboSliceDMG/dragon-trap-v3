import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import {
  Award,
  ChevronRight,
  Crown,
  Flame,
  Home,
  Lock,
  Play,
  RotateCcw,
  Skull,
  Snowflake,
  Sparkles,
  Star,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { ACHIEVEMENTS } from '../../data/achievements';
import { LEVELS } from '../../data/levels';
import type { HudSnapshot } from '../../types/game';

interface GameModalsProps {
  hud: HudSnapshot;
  muted: boolean;
  onToggleMute: () => void;
  onReturnToTitle: () => void;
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
  onToggleMute,
  onReturnToTitle,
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

  useEffect(() => {
    if (hud.phase === 'start') {
      if (titleLeftRef.current) {
        gsap.fromTo(
          titleLeftRef.current,
          { opacity: 0, x: -32 },
          { opacity: 1, x: 0, duration: 0.65, ease: 'power3.out' }
        );
      }
      if (titleRightRef.current) {
        gsap.fromTo(
          titleRightRef.current,
          { opacity: 0, x: 32 },
          { opacity: 1, x: 0, duration: 0.65, delay: 0.1, ease: 'power3.out' }
        );
      }
    } else if (hud.phase !== 'playing' && modalCardRef.current) {
      gsap.fromTo(
        modalCardRef.current,
        { opacity: 0, y: 26, scale: 0.94 },
        { opacity: 1, y: 0, scale: 1, duration: 0.45, ease: 'back.out(1.35)' }
      );
    }
  }, [hud.phase]);

  useEffect(() => {
    if (hud.toast && toastRef.current) {
      gsap.fromTo(
        toastRef.current,
        { opacity: 0, y: -12, scale: 0.92 },
        { opacity: 1, y: 0, scale: 1, duration: 0.25, ease: 'power2.out' }
      );
    }
  }, [hud.toastKey, hud.toast]);

  const selectedLevel = LEVELS[hud.levelIndex];
  const nextLevel = LEVELS[hud.levelIndex + 1];
  const coreLevels = LEVELS.filter((l) => !l.isSecret);
  const totalStars = coreLevels.reduce((sum, _, idx) => sum + (hud.levelStars[idx] || 0), 0);
  const totalBest = coreLevels.reduce((sum, _, idx) => sum + (hud.bestTimes[idx] || 0), 0);

  return (
    <>
      {/* Floating Toast */}
      {hud.toast && (
        <div
          ref={toastRef}
          className="pointer-events-none fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-[#101524]/95 backdrop-blur-md border border-amber-400/50 text-amber-200 text-xs sm:text-sm font-semibold px-4 py-1.5 rounded-full shadow-[0_8px_28px_rgba(0,0,0,0.6)]"
        >
          {hud.toast}
        </div>
      )}

      {/* Active Buff Pill */}
      {hud.phase === 'playing' && (hud.freezeTimer > 0 || hud.speedBoostTimer > 0 || hud.slowTimer > 0) && (
        <div
          className={`pointer-events-none fixed top-20 right-4 z-30 bg-[#0d1220]/95 backdrop-blur-md text-xs font-bold px-3.5 py-1.5 rounded-full shadow-xl border flex items-center gap-1.5 ${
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
              <Zap className="w-3.5 h-3.5 text-amber-300" /> HASTE {hud.speedBoostTimer.toFixed(1)}s
            </>
          ) : (
            <>
              <Snowflake className="w-3.5 h-3.5 text-sky-300" /> CHILLED {hud.slowTimer.toFixed(1)}s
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
                Dragon Trap <span className="text-amber-300">Edition II</span>
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={onOpenAchievements}
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#0e1322]/85 backdrop-blur-md border border-violet-400/40 hover:border-amber-400/70 text-xs transition-colors cursor-pointer"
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
              <button
                onClick={onToggleMute}
                title={muted ? 'Unmute Audio' : 'Mute Audio'}
                className="p-2 rounded-full bg-[#0e1322]/85 backdrop-blur-md border border-slate-700/80 text-slate-200 hover:border-amber-400/60 transition-colors cursor-pointer"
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

              <div className="h-1 w-28 rounded-full bg-gradient-to-r from-amber-400 via-orange-500 to-violet-500 my-4" />

              <p className="text-sm sm:text-base text-slate-200/90 max-w-md leading-relaxed mb-6 drop-shadow">
                Outsmart elemental dragons, shove rune-carved monoliths in chains of three, and race the clock for{' '}
                <span className="text-amber-300 font-semibold">3-Star Mastery</span> across 5 handcrafted chambers.
              </p>

              {/* Primary CTA */}
              <div className="flex flex-wrap items-center gap-3 mb-2">
                <button
                  onClick={onStart}
                  className="btn-fantasy group inline-flex items-center gap-3 rounded-2xl px-8 py-4 text-base sm:text-lg tracking-wider uppercase cursor-pointer shadow-[0_0_35px_rgba(245,184,65,0.45)]"
                >
                  <Play className="w-5 h-5 fill-slate-950 transition-transform group-hover:scale-110" />
                  <span>{selectedLevel.isSecret ? 'Enter Secret Vault' : `Enter Chamber ${selectedLevel.id}`}</span>
                  <ChevronRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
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
                  const stars = hud.levelStars[idx] || 0;
                  const best = hud.bestTimes[idx];
                  const isCurrent = idx === hud.levelIndex;
                  const chamberTitle = lvl.name.split(':')[1]?.trim() ?? lvl.name;

                  if (lockedSecret) {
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
              <span className="key-badge">R-Click / Q</span> Pull Block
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
                onClick={onRetry}
                className="inline-flex items-center justify-center gap-1.5 px-5 py-3 rounded-xl bg-slate-800/90 border border-slate-600/80 text-slate-200 hover:bg-slate-700 text-sm font-semibold w-full sm:w-auto cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Beat Time
              </button>
              <button
                onClick={onNextLevel}
                className="btn-fantasy rounded-xl px-7 py-3 text-sm sm:text-base tracking-wide w-full sm:w-auto cursor-pointer"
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
                onClick={onReturnToTitle}
                className="inline-flex items-center justify-center gap-1.5 px-5 py-3 rounded-xl bg-slate-800/90 border border-slate-600/80 text-slate-200 hover:bg-slate-700 text-sm font-semibold w-full sm:w-auto cursor-pointer"
              >
                <Home className="w-4 h-4" />
                Title
              </button>
              <button
                onClick={onRetry}
                className="btn-fantasy inline-flex items-center justify-center gap-2 rounded-xl px-8 py-3 text-sm sm:text-base w-full sm:w-auto cursor-pointer"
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
              onClick={onPlayAgain}
              className="btn-fantasy rounded-xl px-8 py-3 text-sm sm:text-base w-full sm:w-auto cursor-pointer"
            >
              PLAY AGAIN FROM LEVEL 1
            </button>
          </div>
        </div>
      )}
    </>
  );
}
