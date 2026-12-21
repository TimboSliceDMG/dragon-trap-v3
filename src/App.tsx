import { useCallback, useEffect, useRef, useState } from 'react';
import { GameScene } from './components/scene/GameScene';
import { AchievementsModal, AchievementToast } from './components/ui/AchievementsModal';
import { GameModals } from './components/ui/GameModals';
import { HudBar } from './components/ui/HudBar';
import { TouchControls } from './components/ui/TouchControls';
import { LEVELS } from './data/levels';
import {
  buildHudSnapshot,
  createInitialWorld,
  loadLevelIntoWorld,
  showToast,
  triggerDash,
  triggerPrimaryAction,
  triggerSecondaryAction,
  unlockAchievement,
} from './engine/gameEngine';
import { soundEngine, type MusicTrackKey } from './hooks/useSoundEngine';
import type { GameWorld, HudSnapshot, InputState } from './types/game';

export function App() {
  const worldRef = useRef<GameWorld>(createInitialWorld());
  const inputRef = useRef<InputState>({
    w: false,
    a: false,
    s: false,
    d: false,
    joyX: 0,
    joyY: 0,
    pointerWorldX: 0,
    pointerWorldY: 0,
    pointerActive: false,
  });

  const [levelIndex, setLevelIndex] = useState(0);
  const [hud, setHud] = useState<HudSnapshot>(() => buildHudSnapshot(worldRef.current));
  const [muted, setMuted] = useState(false);
  const [musicOn, setMusicOn] = useState(true);
  const [currentTrack, setCurrentTrack] = useState<MusicTrackKey>('title');
  const [achievementsOpen, setAchievementsOpen] = useState(false);

  const syncHudNow = useCallback(() => {
    setHud(buildHudSnapshot(worldRef.current));
  }, []);

  const startOrLoadLevel = useCallback(
    (idx: number, announce = true) => {
      soundEngine.init();
      const safeIdx = Math.max(0, Math.min(LEVELS.length - 1, idx));
      loadLevelIntoWorld(worldRef.current, safeIdx);
      worldRef.current.phase = 'playing';
      const trackKey = `level_${safeIdx}` as MusicTrackKey;
      soundEngine.setContextTrack(trackKey);
      setCurrentTrack(trackKey);
      if (LEVELS[safeIdx].isSecret) {
        unlockAchievement(worldRef.current, 'secret_seeker', soundEngine);
      }
      if (announce) showToast(worldRef.current, LEVELS[safeIdx].name);
      setLevelIndex(safeIdx);
      syncHudNow();
    },
    [syncHudNow]
  );

  const previewLevelOnTitle = useCallback(
    (idx: number) => {
      soundEngine.init();
      const safeIdx = Math.max(0, Math.min(LEVELS.length - 1, idx));
      loadLevelIntoWorld(worldRef.current, safeIdx);
      worldRef.current.phase = 'start';
      soundEngine.setContextTrack('title');
      setCurrentTrack('title');
      setLevelIndex(safeIdx);
      syncHudNow();
    },
    [syncHudNow]
  );

  const handleReturnToTitle = useCallback(() => {
    soundEngine.init();
    loadLevelIntoWorld(worldRef.current, worldRef.current.levelIndex);
    worldRef.current.phase = 'start';
    soundEngine.setContextTrack('title');
    setCurrentTrack('title');
    syncHudNow();
  }, [syncHudNow]);

  const handleSelectTrack = useCallback((trackKey: MusicTrackKey) => {
    soundEngine.selectTrack(trackKey);
    setCurrentTrack(trackKey);
    setMusicOn(soundEngine.isMusicOn());
  }, []);

  const handleRestart = useCallback(() => {
    startOrLoadLevel(worldRef.current.levelIndex, false);
    showToast(worldRef.current, 'Chamber Reset');
    syncHudNow();
  }, [startOrLoadLevel, syncHudNow]);

  const handlePrimaryClick = useCallback(() => {
    soundEngine.init();
    triggerPrimaryAction(worldRef.current, soundEngine);
  }, []);

  const handleSecondaryClick = useCallback(() => {
    soundEngine.init();
    triggerSecondaryAction(worldRef.current, soundEngine);
  }, []);

  const handleDash = useCallback(() => {
    soundEngine.init();
    triggerDash(worldRef.current, inputRef.current, soundEngine);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const input = inputRef.current;
      if (key === 'w' || e.key === 'ArrowUp') input.w = true;
      if (key === 's' || e.key === 'ArrowDown') input.s = true;
      if (key === 'a' || e.key === 'ArrowLeft') input.a = true;
      if (key === 'd' || e.key === 'ArrowRight') input.d = true;

      if (e.code === 'Space') {
        e.preventDefault();
        handleDash();
      } else if (key === 'f') {
        handlePrimaryClick();
      } else if (key === 'q') {
        handleSecondaryClick();
      } else if (key === 'r' && worldRef.current.phase !== 'start') {
        handleRestart();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const input = inputRef.current;
      if (key === 'w' || e.key === 'ArrowUp') input.w = false;
      if (key === 's' || e.key === 'ArrowDown') input.s = false;
      if (key === 'a' || e.key === 'ArrowLeft') input.a = false;
      if (key === 'd' || e.key === 'ArrowRight') input.d = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [handleDash, handlePrimaryClick, handleSecondaryClick, handleRestart]);

  return (
    <div
      className="relative w-screen h-screen overflow-hidden bg-[#090b10]"
      onPointerDown={() => soundEngine.init()}
    >
      {/* Fullscreen 3D Isometric Dungeon */}
      <GameScene
        worldRef={worldRef}
        inputRef={inputRef}
        levelIndex={levelIndex}
        sound={soundEngine}
        onHudUpdate={setHud}
        onPrimaryClick={handlePrimaryClick}
        onSecondaryClick={handleSecondaryClick}
      />

      {/* Top HUD Overlay (hidden on Title Screen for clean AAA framing) */}
      {hud.phase !== 'start' && (
        <div className="pointer-events-none fixed top-3 inset-x-3 z-20 max-w-6xl mx-auto">
          <HudBar
            hud={hud}
            muted={muted}
            musicOn={musicOn}
            currentTrack={currentTrack}
            onReturnToTitle={handleReturnToTitle}
            onOpenAchievements={() => setAchievementsOpen(true)}
            onSelectLevel={(idx) => startOrLoadLevel(idx)}
            onToggleMute={() => setMuted(soundEngine.toggleMute())}
            onToggleMusic={() => {
              soundEngine.init();
              setMusicOn(soundEngine.toggleMusic());
            }}
            onSelectTrack={handleSelectTrack}
            onRestart={handleRestart}
          />
        </div>
      )}

      {/* Desktop Controls Legend */}
      {hud.phase === 'playing' && (
        <footer className="pointer-events-none hidden md:flex fixed bottom-3 left-1/2 -translate-x-1/2 z-20 items-center gap-4 text-xs text-slate-300/90 bg-[#101420]/85 backdrop-blur-md border border-slate-700/60 rounded-xl px-4 py-2 shadow-xl">
          <span className="flex items-center gap-1.5">
            <span className="key-badge">WASD</span> Move
          </span>
          <span className="flex items-center gap-1.5">
            <span className="key-badge">L-Click / F</span> Push (Chain 3)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="key-badge">R-Click / Q</span> Pull
          </span>
          <span className="flex items-center gap-1.5">
            <span className="key-badge">Space</span> Dash / Shove
          </span>
          <span className="flex items-center gap-1.5">
            <span className="key-badge">R</span> Reset
          </span>
        </footer>
      )}

      {/* Mobile Touch Controls */}
      {hud.phase === 'playing' && (
        <TouchControls
          inputRef={inputRef}
          onPush={handlePrimaryClick}
          onPull={handleSecondaryClick}
          onDash={handleDash}
        />
      )}

      {/* Overlays & Toasts */}
      <GameModals
        hud={hud}
        muted={muted}
        onToggleMute={() => setMuted(soundEngine.toggleMute())}
        onReturnToTitle={handleReturnToTitle}
        onOpenAchievements={() => setAchievementsOpen(true)}
        onPreviewLevel={previewLevelOnTitle}
        onStart={() => startOrLoadLevel(levelIndex)}
        onSelectLevel={(idx) => startOrLoadLevel(idx)}
        onNextLevel={() => startOrLoadLevel(levelIndex + 1)}
        onRetry={handleRestart}
        onPlayAgain={() => startOrLoadLevel(0)}
      />

      {/* Steam-Style Live Achievement Popup & Showcase Modal */}
      <AchievementToast
        achievementId={hud.recentAchievementId}
        popupKey={hud.achievementPopupKey}
      />
      <AchievementsModal
        open={achievementsOpen}
        unlockedIds={hud.unlockedAchievements}
        onClose={() => setAchievementsOpen(false)}
      />
    </div>
  );
}

export default App;
