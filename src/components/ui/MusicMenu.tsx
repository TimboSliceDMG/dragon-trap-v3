import { useEffect, useRef, useState } from 'react';
import { Music, Pause, Play, Sparkles, Volume2 } from 'lucide-react';
import { MUSIC_TRACK_LIST, type MusicTrackKey } from '../../hooks/useSoundEngine';

interface MusicMenuProps {
  muted: boolean;
  musicOn: boolean;
  currentTrack: MusicTrackKey;
  onToggleMusic: () => void;
  onSelectTrack: (trackKey: MusicTrackKey) => void;
}

export function MusicMenu({
  muted,
  musicOn,
  currentTrack,
  onToggleMusic,
  onSelectTrack,
}: MusicMenuProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };

    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const activeTrack = MUSIC_TRACK_LIST.find((t) => t.key === currentTrack) ?? MUSIC_TRACK_LIST[0];
  const isPlaying = musicOn && !muted;

  return (
    <div ref={containerRef} className="relative">
      <button
        onClick={() => setOpen((prev) => !prev)}
        title={`Soundtrack: ${activeTrack.title} (Click to choose track)`}
        aria-expanded={open}
        aria-haspopup="menu"
        className={`p-2 rounded-xl border transition-colors cursor-pointer ${
          open
            ? 'bg-violet-500/35 border-violet-300/70 text-violet-100 shadow-[0_0_12px_rgba(139,92,246,0.35)]'
            : isPlaying
              ? 'bg-violet-500/20 border-violet-400/50 text-violet-200 hover:bg-violet-500/30'
              : 'bg-slate-800/85 border-slate-700/80 text-slate-500 hover:text-slate-300'
        }`}
      >
        <Music className="w-3.5 h-3.5" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-64 rounded-2xl bg-[#0d111d]/95 backdrop-blur-xl border border-slate-700/75 border-t-violet-400/40 shadow-[0_18px_48px_rgba(0,0,0,0.78)] p-2 z-50"
        >
          {/* Header with Pause/Play toggle */}
          <div className="flex items-center justify-between px-2 py-1.5 mb-1 border-b border-slate-800/90">
            <div className="flex items-center gap-1.5">
              <Music className="w-3.5 h-3.5 text-violet-300" />
              <span className="text-[10px] font-bold uppercase tracking-widest text-slate-300">
                Soundtrack
              </span>
            </div>
            <button
              onClick={onToggleMusic}
              className={`flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold uppercase tracking-wider border transition-colors cursor-pointer ${
                musicOn
                  ? 'bg-violet-500/20 border-violet-400/40 text-violet-200 hover:bg-violet-500/35'
                  : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-slate-200'
              }`}
            >
              {musicOn ? (
                <>
                  <Pause className="w-2.5 h-2.5" /> Pause
                </>
              ) : (
                <>
                  <Play className="w-2.5 h-2.5" /> Play
                </>
              )}
            </button>
          </div>

          {/* Track List */}
          <div className="flex flex-col gap-0.5 max-h-72 overflow-y-auto">
            {MUSIC_TRACK_LIST.map((track) => {
              const selected = track.key === currentTrack;
              return (
                <button
                  key={track.key}
                  role="menuitemradio"
                  aria-checked={selected}
                  onClick={() => onSelectTrack(track.key)}
                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left transition-all cursor-pointer ${
                    selected
                      ? 'bg-violet-500/25 border border-violet-400/50 text-violet-100'
                      : 'border border-transparent text-slate-300 hover:bg-slate-800/80 hover:text-white'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-semibold truncate">{track.title}</span>
                      {track.isSecret && (
                        <Sparkles className="w-3 h-3 text-amber-300 shrink-0" />
                      )}
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">
                      {track.subtitle} · {track.bpm} BPM
                    </div>
                  </div>
                  <div className="shrink-0">
                    {selected && isPlaying ? (
                      <Volume2 className="w-3.5 h-3.5 text-violet-300 animate-pulse" />
                    ) : (
                      <Play className={`w-3 h-3 ${selected ? 'text-violet-300' : 'text-slate-500'}`} />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
