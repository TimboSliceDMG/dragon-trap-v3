import { Suspense, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { LEVELS } from '../../data/levels';
import { buildHudSnapshot, stepWorld } from '../../engine/gameEngine';
import type { SoundController } from '../../hooks/useSoundEngine';
import type { GameWorld, HudSnapshot, InputState } from '../../types/game';
import { CameraRig } from './CameraRig';
import { DragonsLayer } from './DragonsLayer';
import { DungeonArena } from './DungeonArena';
import { EffectsLayer } from './EffectsLayer';
import { MovableBlocks } from './MovableBlocks';
import { PickupsLayer } from './PickupsLayer';
import { PlayerKnight } from './PlayerKnight';

interface GameSceneProps {
  worldRef: React.MutableRefObject<GameWorld>;
  inputRef: React.MutableRefObject<InputState>;
  levelIndex: number;
  sound: SoundController;
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onPrimaryClick: () => void;
  onSecondaryClick: () => void;
}

function SimulationTicker({
  worldRef,
  inputRef,
  sound,
  onHudUpdate,
}: {
  worldRef: React.MutableRefObject<GameWorld>;
  inputRef: React.MutableRefObject<InputState>;
  sound: SoundController;
  onHudUpdate: (snapshot: HudSnapshot) => void;
}) {
  const hudAccum = useRef(0);
  const lastPhase = useRef(worldRef.current.phase);
  const lastToastKey = useRef(worldRef.current.toastKey);
  const lastAchKey = useRef(worldRef.current.achievementPopupKey);

  useFrame((_, dt) => {
    const world = worldRef.current;
    stepWorld(world, inputRef.current, dt, sound);

    hudAccum.current += dt;
    const urgentChange =
      world.phase !== lastPhase.current ||
      world.toastKey !== lastToastKey.current ||
      world.achievementPopupKey !== lastAchKey.current;
    if (urgentChange || hudAccum.current >= 0.065) {
      hudAccum.current = 0;
      lastPhase.current = world.phase;
      lastToastKey.current = world.toastKey;
      lastAchKey.current = world.achievementPopupKey;
      onHudUpdate(buildHudSnapshot(world));
    }
  });

  return null;
}

export function GameScene({
  worldRef,
  inputRef,
  levelIndex,
  sound,
  onHudUpdate,
  onPrimaryClick,
  onSecondaryClick,
}: GameSceneProps) {
  const theme = LEVELS[levelIndex].theme;

  return (
    <div
      className="w-full h-full relative"
      onContextMenu={(e) => e.preventDefault()}
    >
      <Canvas
        dpr={[1, 2]}
        shadows
        camera={{ fov: 35, near: 0.5, far: 160, position: [0, 22.0, 8.2] }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <color attach="background" args={[theme.fogColor]} />
        <fog attach="fog" args={[theme.fogColor, 42, 120]} />

        {/* Atmospheric Dungeon Lighting */}
        <ambientLight intensity={0.72} color={theme.ambientColor} />
        <hemisphereLight args={['#c7d2fe', '#111827', 0.55]} />
        <directionalLight
          position={[12, 26, 14]}
          intensity={1.55}
          color="#fff7ed"
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-camera-left={-22}
          shadow-camera-right={22}
          shadow-camera-top={18}
          shadow-camera-bottom={-18}
          shadow-camera-near={2}
          shadow-camera-far={70}
          shadow-bias={-0.0005}
        />

        <Suspense fallback={null}>
          <CameraRig worldRef={worldRef} levelIndex={levelIndex} />
          <DungeonArena
            worldRef={worldRef}
            inputRef={inputRef}
            levelIndex={levelIndex}
            onPrimaryClick={onPrimaryClick}
            onSecondaryClick={onSecondaryClick}
          />
          <MovableBlocks worldRef={worldRef} levelIndex={levelIndex} />
          <PlayerKnight worldRef={worldRef} />
          <DragonsLayer worldRef={worldRef} levelIndex={levelIndex} />
          <PickupsLayer worldRef={worldRef} />
          <EffectsLayer worldRef={worldRef} />
          <SimulationTicker
            worldRef={worldRef}
            inputRef={inputRef}
            sound={sound}
            onHudUpdate={onHudUpdate}
          />
        </Suspense>
      </Canvas>
    </div>
  );
}
