import { useRef } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { Award, Lock, Sparkles, Trophy, X } from 'lucide-react';
import { ACHIEVEMENT_MAP, ACHIEVEMENTS } from '../../data/achievements';
import type { AchievementRarity } from '../../types/game';

interface AchievementToastProps {
  achievementId: string | null;
  popupKey: number;
  reduceMotion?: boolean;
}

const RARITY_STYLES: Record<AchievementRarity, { badge: string; border: string; glow: string }> = {
  common: {
    badge: 'bg-slate-700/80 text-slate-200 border-slate-500/60',
    border: 'border-slate-500/60',
    glow: 'from-slate-500/20',
  },
  rare: {
    badge: 'bg-sky-500/20 text-sky-300 border-sky-400/50',
    border: 'border-sky-400/60',
    glow: 'from-sky-500/25',
  },
  epic: {
    badge: 'bg-violet-500/20 text-violet-300 border-violet-400/50',
    border: 'border-violet-400/60',
    glow: 'from-violet-500/25',
  },
  legendary: {
    badge: 'bg-amber-500/20 text-amber-300 border-amber-400/60',
    border: 'border-amber-400/75',
    glow: 'from-amber-500/30',
  },
};

/** Authentic Steam-style slide-in achievement popup in the bottom-right corner */
export function AchievementToast({ achievementId, popupKey, reduceMotion = false }: AchievementToastProps) {
  const ref = useRef<HTMLDivElement>(null);
  const def = achievementId ? ACHIEVEMENT_MAP[achievementId] : null;

  useGSAP(
    () => {
      if (def && ref.current && !reduceMotion) {
        gsap.fromTo(
          ref.current,
          { opacity: 0, x: 48, scale: 0.94 },
          { opacity: 1, x: 0, scale: 1, duration: 0.45, ease: 'back.out(1.4)' }
        );
      }
    },
    { dependencies: [def, popupKey, reduceMotion] }
  );

  if (!def) return null;
  const style = RARITY_STYLES[def.rarity];

  return (
    <div
      ref={ref}
      className={`pointer-events-none fixed bottom-5 right-5 z-50 w-80 bg-gradient-to-r ${style.glow} via-[#121826]/96 to-[#0c101b]/98 backdrop-blur-xl border ${style.border} rounded-2xl p-3.5 shadow-[0_18px_50px_rgba(0,0,0,0.8)] flex items-center gap-3`}
    >
      <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-amber-300 via-amber-500 to-orange-600 flex items-center justify-center shrink-0 shadow-[0_0_18px_rgba(245,184,65,0.45)] border border-amber-200/60">
        <Trophy className="w-5 h-5 text-slate-950" />
      </div>
      <div className="min-w-0">
        <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-300 flex items-center gap-1">
          <Sparkles className="w-3 h-3" /> Achievement Unlocked
        </div>
        <div className="text-sm font-extrabold text-white truncate">{def.title}</div>
        <div className="text-[11px] text-slate-300/90 line-clamp-2 leading-snug">{def.description}</div>
      </div>
    </div>
  );
}

interface AchievementsModalProps {
  open: boolean;
  unlockedIds: string[];
  reduceMotion?: boolean;
  onClose: () => void;
}

export function AchievementsModal({ open, unlockedIds, reduceMotion = false, onClose }: AchievementsModalProps) {
  const cardRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (open && cardRef.current && !reduceMotion) {
        gsap.fromTo(
          cardRef.current,
          { opacity: 0, y: 20, scale: 0.96 },
          { opacity: 1, y: 0, scale: 1, duration: 0.35, ease: 'power3.out' }
        );
      }
    },
    { dependencies: [open, reduceMotion] }
  );

  if (!open) return null;

  const unlockedSet = new Set(unlockedIds);
  const pct = Math.round((unlockedSet.size / ACHIEVEMENTS.length) * 100);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        ref={cardRef}
        onClick={(e) => e.stopPropagation()}
        className="bg-gradient-to-b from-[#161c2e] to-[#0c101b] border border-slate-600/60 rounded-3xl max-w-2xl w-full max-h-[84vh] flex flex-col overflow-hidden shadow-[0_28px_90px_rgba(0,0,0,0.9)]"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400/20 border border-amber-400/50 flex items-center justify-center">
              <Award className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h3 className="font-fantasy text-lg sm:text-xl font-extrabold text-amber-200 tracking-wide">
                ACHIEVEMENTS
              </h3>
              <p className="text-xs text-slate-400">
                {unlockedSet.size} of {ACHIEVEMENTS.length} unlocked ({pct}%)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800/80 border border-slate-700 text-slate-300 hover:text-white hover:bg-slate-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="px-6 pt-3 pb-1">
          <div className="w-full h-2 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
            <div
              className="h-full bg-gradient-to-r from-amber-400 via-orange-400 to-violet-500 transition-all duration-500"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        {/* Achievements List */}
        <div className="p-6 pt-3 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {ACHIEVEMENTS.map((ach) => {
            const isUnlocked = unlockedSet.has(ach.id);
            const style = RARITY_STYLES[ach.rarity];
            const hideDesc = ach.secret && !isUnlocked;
            return (
              <div
                key={ach.id}
                className={`flex items-start gap-3 p-3 rounded-2xl border transition-all ${
                  isUnlocked
                    ? `bg-gradient-to-r ${style.glow} to-[#111726]/90 ${style.border}`
                    : 'bg-[#0b0f19]/80 border-slate-800/90 opacity-70'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                    isUnlocked
                      ? 'bg-amber-400/20 border-amber-400/60 text-amber-300'
                      : 'bg-slate-900 border-slate-800 text-slate-600'
                  }`}
                >
                  {isUnlocked ? <Trophy className="w-5 h-5" /> : <Lock className="w-4 h-4" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-xs font-bold truncate ${isUnlocked ? 'text-white' : 'text-slate-400'}`}>
                      {hideDesc ? 'Hidden Achievement' : ach.title}
                    </span>
                    <span
                      className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border shrink-0 ${style.badge}`}
                    >
                      {ach.rarity}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                    {hideDesc ? 'Keep exploring the dungeon to reveal this secret.' : ach.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
