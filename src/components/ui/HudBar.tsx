import { Award, Clock, Flame, Heart, Home, RotateCcw, Shield, Volume2, VolumeX } from 'lucide-react';
import { LEVELS } from '../../data/levels';
import type { MusicTrackKey } from '../../hooks/useSoundEngine';
import type { HudSnapshot } from '../../types/game';
import { MusicMenu } from './MusicMenu';

interface HudBarProps {
  hud: HudSnapshot;
  muted: boolean;
  musicOn: boolean;
  currentTrack: MusicTrackKey;
  onReturnToTitle: () => void;
  onOpenAchievements: () => void;
  onSelectLevel: (idx: number) => void;
  onToggleMute: () => void;
  onToggleMusic: () => void;
  onSelectTrack: (trackKey: MusicTrackKey) => void;
  onRestart: () => void;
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
  onReturnToTitle,
  onOpenAchievements,
  onSelectLevel,
  onToggleMute,
  onToggleMusic,
  onSelectTrack,
  onRestart,
}: HudBarProps) {
  return (
    <header className="pointer-events-auto flex flex-wrap items-center justify-between gap-2 sm:gap-3 bg-[#0d111d]/88 backdrop-blur-xl border border-slate-700/60 border-t-slate-500/35 rounded-2xl px-3 py-2 sm:px-4 shadow-[0_14px_40px_rgba(0,0,0,0.65)]">
      {/* Left: Crest & Active Chamber */}
      <div className="flex items-center gap-2.5">
        <button
          onClick={onReturnToTitle}
          title="Return to Title Screen"
          className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-300 via-amber-500 to-orange-700 flex items-center justify-center shadow-[0_0_16px_rgba(245,184,65,0.35)] border border-amber-200/50 hover:brightness-110 transition-all cursor-pointer"
        >
          <Flame className="w-5 h-5 text-slate-950 fill-slate-950/20" />
        </button>
        <div>
          <div className="flex items-center gap-1.5">
            <h1 className="font-fantasy text-sm sm:text-base font-extrabold bg-gradient-to-r from-amber-200 via-amber-400 to-orange-300 bg-clip-text text-transparent leading-tight tracking-wider">
              DRAGON TRAP
            </h1>
            <span className="text-[9px] font-bold uppercase tracking-widest px-1.5 py-0.5 rounded bg-violet-500/20 border border-violet-400/40 text-violet-200">
              V2
            </span>
          </div>
          <p className="text-[11px] text-slate-400 font-medium truncate max-w-[165px] sm:max-w-none">
            {hud.levelName}
          </p>
        </div>
      </div>

      {/* Center: Tactile Game Stats */}
      <div className="flex flex-wrap items-center gap-2.5 sm:gap-4">
        {/* Hearts */}
        <div className="flex flex-col items-center">
          <span className="text-[9px] uppercase tracking-widest text-slate-400 font-semibold">Health</span>
          <div className="flex items-center gap-1 mt-0.5">
            {Array.from({ length: hud.maxHearts }).map((_, i) => {
              const active = i < hud.hearts;
              return (
                <Heart
                  key={i}
                  className={`w-4 h-4 transition-all duration-200 ${
                    active
                      ? 'text-rose-500 fill-rose-500 drop-shadow-[0_0_6px_rgba(244,63,94,0.65)]'
                      : 'text-slate-700 fill-slate-800/60 scale-90'
                  }`}
                />
              );
            })}
          </div>
        </div>

        <div className="hidden sm:block h-6 w-px bg-slate-700/60" />

        {/* Trapped */}
        <div className="flex flex-col items-center">
          <span className="text-[9px] uppercase tracking-widest text-slate-400 font-semibold">Sealed</span>
          <div className="flex items-center gap-1 text-xs sm:text-sm font-bold text-emerald-400 mt-0.5">
            <Shield className="w-3.5 h-3.5 text-emerald-400/80" />
            <span>
              {hud.trappedCount}/{hud.totalDragons}
            </span>
          </div>
        </div>

        {/* Dragon Area */}
        <div className="flex flex-col items-center min-w-[68px]">
          <span className="text-[9px] uppercase tracking-widest text-slate-400 font-semibold">Area</span>
          <div className="text-xs sm:text-sm font-bold text-amber-300 mt-0.5 tabular-nums">
            {hud.reachableArea} <span className="text-[10px] font-medium text-amber-300/70">tiles</span>
          </div>
        </div>

        {/* Timer vs 3★ Par */}
        <div className="hidden sm:flex flex-col items-center min-w-[74px]">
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

        {/* Dash Meter */}
        <div className="flex flex-col items-start min-w-[82px]">
          <div className="flex justify-between w-full text-[9px] uppercase tracking-widest text-slate-400 font-semibold">
            <span>Dash</span>
            <span className={hud.dashCooldown <= 0 ? 'text-cyan-300' : 'text-slate-400'}>
              {hud.dashCooldown <= 0 ? 'READY' : `${hud.dashCooldown.toFixed(1)}s`}
            </span>
          </div>
          <div className="w-full h-2 bg-slate-900 rounded-full overflow-hidden mt-1 border border-slate-700/80">
            <div
              className="h-full bg-gradient-to-r from-cyan-400 via-sky-400 to-violet-500 transition-all duration-75 shadow-[0_0_8px_rgba(56,189,248,0.6)]"
              style={{ width: `${Math.round(hud.dashRatio * 100)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Right: Chamber Switcher, Audio, Reset, Menu */}
      <div className="flex items-center gap-1.5">
        <div className="hidden xl:flex items-center gap-1 bg-[#090c15] border border-slate-700/70 rounded-xl p-1">
          {LEVELS.map((lvl, idx) => {
            if (lvl.isSecret && !hud.secretUnlocked) return null;
            const isCurrent = idx === hud.levelIndex;
            const isDone = hud.completedLevels.includes(idx);
            const stars = hud.levelStars[idx] || 0;
            return (
              <button
                key={lvl.id}
                onClick={() => onSelectLevel(idx)}
                title={stars > 0 ? `${lvl.name} (${'★'.repeat(stars)})` : lvl.name}
                className={`px-2 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  isCurrent
                    ? 'bg-gradient-to-b from-amber-300 to-amber-500 text-slate-950 shadow'
                    : lvl.isSecret
                      ? 'bg-teal-900/60 text-amber-300 border border-amber-400/50 hover:bg-teal-800/70'
                      : isDone
                        ? 'bg-emerald-900/50 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-800/60'
                        : 'bg-slate-800/70 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {lvl.isSecret ? (isDone ? '★✓' : '★') : isDone ? `${lvl.id}✓` : lvl.id}
              </button>
            );
          })}
        </div>

        <MusicMenu
          muted={muted}
          musicOn={musicOn}
          currentTrack={currentTrack}
          onToggleMusic={onToggleMusic}
          onSelectTrack={onSelectTrack}
        />

        <button
          onClick={onToggleMute}
          title={muted ? 'Unmute All Audio' : 'Mute All Audio'}
          className="p-2 rounded-xl bg-slate-800/85 border border-slate-700/80 text-slate-200 hover:bg-slate-700 transition-colors cursor-pointer"
        >
          {muted ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5 text-emerald-400" />}
        </button>

        <button
          onClick={onOpenAchievements}
          title="View Achievements"
          className="p-2 rounded-xl bg-slate-800/85 border border-amber-400/35 text-amber-300 hover:bg-amber-400/15 transition-colors cursor-pointer"
        >
          <Award className="w-3.5 h-3.5" />
        </button>

        <button
          onClick={onRestart}
          title="Restart Chamber (R)"
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-800/85 border border-slate-700/80 text-xs font-semibold text-slate-200 hover:bg-slate-700 hover:border-slate-500 transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Reset</span>
        </button>

        <button
          onClick={onReturnToTitle}
          title="Back to Title Screen"
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-800/85 border border-amber-400/40 text-xs font-semibold text-amber-200 hover:bg-amber-400/15 hover:border-amber-400/70 transition-colors cursor-pointer"
        >
          <Home className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Menu</span>
        </button>
      </div>
    </header>
  );
}
