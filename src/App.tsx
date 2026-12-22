import { useCallback, useEffect, useRef, useState } from 'react';
import { GameScene } from './components/scene/GameScene';
import { AchievementsModal, AchievementToast } from './components/ui/AchievementsModal';
import { ArmoryModal } from './components/ui/ArmoryModal';
import { GameModals } from './components/ui/GameModals';
import { HudBar } from './components/ui/HudBar';
import { PlayerInspectModal } from './components/ui/PlayerInspectModal';
import { TouchControls } from './components/ui/TouchControls';
import { LEVELS } from './data/levels';
import {
  buildHudSnapshot,
  createInitialWorld,
  devUnlockAllSkills,
  loadLevelIntoWorld,
  resetSkillTree,
  showToast,
  toggleEquipSkill,
  triggerDash,
  triggerPrimaryAction,
  triggerSecondaryAction,
  unlockAchievement,
  unlockSkill,
} from './engine/gameEngine';
import { useAccessibilitySettings } from './hooks/useAccessibilitySettings';
import { usePlayerProfile } from './hooks/usePlayerProfile';
import { soundEngine, type MusicTrackKey } from './hooks/useSoundEngine';
import type { GameWorld, HudSnapshot, InputState, SkillId } from './types/game';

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
    rightMouseHeld: false,
  });

  const [levelIndex, setLevelIndex] = useState(0);
  const [hud, setHud] = useState<HudSnapshot>(() => buildHudSnapshot(worldRef.current));
  const [muted, setMuted] = useState(false);
  const [musicOn, setMusicOn] = useState(true);
  const [currentTrack, setCurrentTrack] = useState<MusicTrackKey>('title');
  const [achievementsOpen, setAchievementsOpen] = useState(false);
  const [armoryOpen, setArmoryOpen] = useState(false);
  const [inspectOpen, setInspectOpen] = useState(false);
  const [touchVisible, setTouchVisible] = useState(false);
  const {
    profile: playerProfile,
    displayName: playerDisplayName,
    setPlayerName,
    selectHero,
    selectSkin,
  } = usePlayerProfile();
  const {
    settings: accessibility,
    prefersReducedMotion,
    effectiveShakeIntensity,
    effectiveReduceFlashes,
    effectiveReduceMotion,
    setShakeIntensity,
    toggleReduceFlashes,
    toggleReduceMotion,
    cycleTouchControlsMode,
  } = useAccessibilitySettings();

  const syncHudNow = useCallback(() => {
    setHud(buildHudSnapshot(worldRef.current));
  }, []);

  const isLevelUnlocked = useCallback((idx: number) => {
    const lvl = LEVELS[idx];
    if (!lvl) return false;
    if (lvl.isSecret) return worldRef.current.secretUnlocked || import.meta.env.DEV;
    if (idx === 0) return true;
    return worldRef.current.completedLevels.has(idx - 1);
  }, []);

  const startOrLoadLevel = useCallback(
    (idx: number, announce = true) => {
      soundEngine.init();
      const safeIdx = Math.max(0, Math.min(LEVELS.length - 1, idx));
      if (!isLevelUnlocked(safeIdx)) {
        showToast(worldRef.current, `Seal Chamber ${safeIdx} first to unlock!`);
        syncHudNow();
        return;
      }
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
    [isLevelUnlocked, syncHudNow]
  );

  const previewLevelOnTitle = useCallback(
    (idx: number) => {
      soundEngine.init();
      const safeIdx = Math.max(0, Math.min(LEVELS.length - 1, idx));
      if (!isLevelUnlocked(safeIdx)) return;
      loadLevelIntoWorld(worldRef.current, safeIdx);
      worldRef.current.phase = 'start';
      soundEngine.setContextTrack('title');
      setCurrentTrack('title');
      setLevelIndex(safeIdx);
      syncHudNow();
    },
    [isLevelUnlocked, syncHudNow]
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

  const handleUnlockSkill = useCallback(
    (skillId: SkillId) => {
      soundEngine.init();
      unlockSkill(worldRef.current, skillId, soundEngine);
      syncHudNow();
    },
    [syncHudNow]
  );

  const handleToggleEquip = useCallback(
    (skillId: SkillId) => {
      soundEngine.init();
      toggleEquipSkill(worldRef.current, skillId, soundEngine);
      syncHudNow();
    },
    [syncHudNow]
  );

  const handleResetSkillTree = useCallback(() => {
    soundEngine.init();
    resetSkillTree(worldRef.current, soundEngine);
    syncHudNow();
  }, [syncHudNow]);

  const handleDevUnlockAll = useCallback(() => {
    soundEngine.init();
    devUnlockAllSkills(worldRef.current, soundEngine);
    syncHudNow();
  }, [syncHudNow]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target !== null &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);

      if (e.key === 'Escape') {
        setArmoryOpen(false);
        setAchievementsOpen(false);
        setInspectOpen(false);
        if (isTyping) target.blur();
        return;
      }

      if (isTyping) return;

      const key = e.key.toLowerCase();
      const input = inputRef.current;
      if (key === 'w' || e.key === 'ArrowUp') input.w = true;
      if (key === 's' || e.key === 'ArrowDown') input.s = true;
      if (key === 'a' || e.key === 'ArrowLeft') input.a = true;
      if (key === 'd' || e.key === 'ArrowRight') input.d = true;

      if (import.meta.env.DEV && e.shiftKey && key === 's') {
        e.preventDefault();
        const secretIdx = LEVELS.findIndex((l) => l.isSecret);
        if (secretIdx >= 0) startOrLoadLevel(secretIdx);
        return;
      }

      if (key === 'i') {
        setArmoryOpen((prev) => !prev);
        return;
      }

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

    const onPointerUp = (e: PointerEvent) => {
      if (e.button === 2 || (e.buttons & 2) === 0) {
        inputRef.current.rightMouseHeld = false;
      }
    };

    const onWindowBlur = () => {
      const input = inputRef.current;
      input.w = false;
      input.a = false;
      input.s = false;
      input.d = false;
      input.rightMouseHeld = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('blur', onWindowBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('blur', onWindowBlur);
    };
  }, [handleDash, handlePrimaryClick, handleSecondaryClick, handleRestart, startOrLoadLevel]);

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
        shakeIntensity={effectiveShakeIntensity}
        reduceFlashes={effectiveReduceFlashes}
        reduceMotion={effectiveReduceMotion}
        onHudUpdate={setHud}
        onPrimaryClick={handlePrimaryClick}
        onSecondaryClick={handleSecondaryClick}
      />

      {/* Top 3-Zone HUD Overlay (hidden on Title Screen for clean AAA framing) */}
      {hud.phase !== 'start' && (
        <div className="pointer-events-none fixed top-3 inset-x-3 sm:inset-x-4 z-20 max-w-[1440px] mx-auto">
          <HudBar
            hud={hud}
            muted={muted}
            musicOn={musicOn}
            currentTrack={currentTrack}
            accessibility={accessibility}
            prefersReducedMotion={prefersReducedMotion}
            onChangeShakeIntensity={setShakeIntensity}
            onToggleReduceFlashes={toggleReduceFlashes}
            onToggleReduceMotion={toggleReduceMotion}
            onCycleTouchMode={cycleTouchControlsMode}
            onReturnToTitle={handleReturnToTitle}
            onOpenArmory={() => setArmoryOpen(true)}
            onToggleEquip={handleToggleEquip}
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

      {/* Desktop Controls Legend (auto-hides when Touch Controls are active to prevent overlap) */}
      {hud.phase === 'playing' && !touchVisible && (
        <footer className="pointer-events-none hidden lg:flex fixed bottom-3 left-1/2 -translate-x-1/2 z-20 items-center gap-4 text-xs text-slate-300/90 bg-[#101420]/85 backdrop-blur-md border border-slate-700/60 rounded-xl px-4 py-2 shadow-xl">
          <span className="flex items-center gap-1.5">
            <span className="key-badge">WASD</span> Move
          </span>
          <span className="flex items-center gap-1.5">
            <span className="key-badge">L-Click / F</span> Push (Chain 3)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="key-badge">Hold R-Click + WASD</span>{' '}
            {hud.equippedGear.hands === 'silver_gauntlets' ? 'Drag / Pull (×2)' : 'Drag / Pull'}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="key-badge">Space</span>{' '}
            {hud.maxDashCharges > 1 ? 'Double Dash' : 'Dash / Shove'}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="key-badge">I</span> Armory
          </span>
          <span className="flex items-center gap-1.5">
            <span className="key-badge">R</span> Reset
          </span>
        </footer>
      )}

      {/* Mobile / Tablet Touch Controls */}
      {hud.phase === 'playing' && (
        <TouchControls
          inputRef={inputRef}
          hud={hud}
          mode={accessibility.touchControlsMode}
          onVisibilityChange={setTouchVisible}
          onPush={handlePrimaryClick}
          onPull={handleSecondaryClick}
          onDash={handleDash}
        />
      )}

      {/* Overlays & Toasts */}
      <GameModals
        hud={hud}
        muted={muted}
        playerProfile={playerProfile}
        accessibility={accessibility}
        prefersReducedMotion={prefersReducedMotion}
        onChangePlayerName={setPlayerName}
        onSelectHero={selectHero}
        onOpenPlayerInspect={() => setInspectOpen(true)}
        onChangeShakeIntensity={setShakeIntensity}
        onToggleReduceFlashes={toggleReduceFlashes}
        onToggleReduceMotion={toggleReduceMotion}
        onCycleTouchMode={cycleTouchControlsMode}
        onToggleMute={() => setMuted(soundEngine.toggleMute())}
        onReturnToTitle={handleReturnToTitle}
        onOpenArmory={() => setArmoryOpen(true)}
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
        reduceMotion={effectiveReduceMotion}
      />
      <AchievementsModal
        open={achievementsOpen}
        unlockedIds={hud.unlockedAchievements}
        reduceMotion={effectiveReduceMotion}
        onClose={() => setAchievementsOpen(false)}
      />
      <ArmoryModal
        open={armoryOpen}
        hud={hud}
        reduceMotion={effectiveReduceMotion}
        onClose={() => setArmoryOpen(false)}
        onUnlockSkill={handleUnlockSkill}
        onToggleEquip={handleToggleEquip}
        onResetTree={handleResetSkillTree}
        onDevUnlockAll={handleDevUnlockAll}
      />
      <PlayerInspectModal
        open={inspectOpen}
        profile={playerProfile}
        displayName={playerDisplayName}
        equippedRelicCount={Object.values(hud.equippedGear).filter(Boolean).length}
        reduceMotion={effectiveReduceMotion}
        onClose={() => setInspectOpen(false)}
        onChangeName={setPlayerName}
        onSelectHero={selectHero}
        onSelectSkin={selectSkin}
      />
    </div>
  );
}

export default App;
