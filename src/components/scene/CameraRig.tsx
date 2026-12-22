import { useEffect, useRef } from 'react';
import { useGSAP } from '@gsap/react';
import { useFrame, useThree } from '@react-three/fiber';
import gsap from 'gsap';
import * as THREE from 'three';
import { GAME_CONFIG } from '../../data/gameConfig';
import type { GameWorld } from '../../types/game';

interface CameraRigProps {
  worldRef: React.MutableRefObject<GameWorld>;
  levelIndex: number;
  shakeIntensity: number;
  reduceMotion: boolean;
}

/** Lightweight multi-octave smooth noise for trauma-based camera offset shake */
function traumaNoise(t: number, seed: number): number {
  return (
    Math.sin(t * 1.0 + seed) * 0.55 +
    Math.sin(t * 2.13 + seed * 1.7) * 0.3 +
    Math.sin(t * 4.37 + seed * 3.1) * 0.15
  );
}

export function CameraRig({ worldRef, levelIndex, shakeIntensity, reduceMotion }: CameraRigProps) {
  const { camera, size, gl } = useThree();
  const introOffset = useRef({ y: 0, z: 0 });
  const basePosition = useRef(new THREE.Vector3(0, 22.0, 8.2));
  const lookTarget = useRef(new THREE.Vector3(0, 0, 0));
  const targetZoom = useRef(1.0);
  const currentZoom = useRef(1.0);

  useGSAP(
    () => {
      if (reduceMotion) {
        introOffset.current.y = 0;
        introOffset.current.z = 0;
        return;
      }
      introOffset.current.y = GAME_CONFIG.camera.introOffsetY;
      introOffset.current.z = GAME_CONFIG.camera.introOffsetZ;
      gsap.to(introOffset.current, {
        y: 0,
        z: 0,
        duration: GAME_CONFIG.camera.introDurationSec,
        ease: 'power3.out',
      });
    },
    { dependencies: [levelIndex, reduceMotion] }
  );

  useEffect(() => {
    const dom = gl.domElement;
    const onWheel = (e: WheelEvent) => {
      if (worldRef.current.phase === 'start') return;
      e.preventDefault();
      const step = Math.sign(e.deltaY) * 0.08;
      targetZoom.current = THREE.MathUtils.clamp(
        targetZoom.current + step,
        GAME_CONFIG.camera.minZoom,
        GAME_CONFIG.camera.maxZoom
      );
    };
    dom.addEventListener('wheel', onWheel, { passive: false });
    return () => dom.removeEventListener('wheel', onWheel);
  }, [gl, worldRef]);

  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, GAME_CONFIG.simulation.maxDelta);
    const world = worldRef.current;
    const aspect = size.width / Math.max(1, size.height);
    // Keep the entire arena comfortably framed (scales cleanly for 37x25 arenas)
    const zoomFactor = aspect < 1.35 ? Math.min(1.65, 1.35 / Math.max(0.6, aspect)) : 1.0;
    const boardScale = Math.max(world.cols / 19, world.rows / 13);

    currentZoom.current = THREE.MathUtils.damp(
      currentZoom.current,
      world.phase === 'start' ? 1.0 : targetZoom.current,
      GAME_CONFIG.camera.zoomDamp,
      dt
    );

    const effectiveZoom = zoomFactor * boardScale * currentZoom.current;

    let desiredTargetX = 0;
    let desiredTargetZ = 0;
    let desiredPosX = 0;
    let desiredPosY = 22.0 * effectiveZoom + introOffset.current.y;
    let desiredPosZ = 8.2 * effectiveZoom + introOffset.current.z;

    if (world.phase === 'start') {
      // Slow cinematic AAA hero orbit framing the live 3D dungeon behind the title screen
      const t = clock.getElapsedTime() * 0.16;
      desiredPosX = Math.sin(t) * 5.8 * boardScale;
      desiredPosY = 14.5 * zoomFactor * boardScale;
      desiredPosZ = (14.5 * zoomFactor + Math.cos(t) * 2.2) * boardScale;
    } else {
      // Gently lean the camera toward the player; track right onto the knight when zoomed in
      const playerWorldX = world.player.x - world.cols / 2;
      const playerWorldZ = world.player.y - world.rows / 2;
      const zoomInT = THREE.MathUtils.clamp((1.0 - currentZoom.current) / 0.66, 0, 1);
      const followStrength = THREE.MathUtils.lerp(0.32, 0.96, zoomInT);

      const panLimitRatio = THREE.MathUtils.lerp(0.36, 0.49, zoomInT);
      const maxPanX = Math.max(0, world.cols * panLimitRatio);
      const maxPanZ = Math.max(0, world.rows * panLimitRatio);
      desiredTargetX = THREE.MathUtils.clamp(playerWorldX * followStrength, -maxPanX, maxPanX);
      desiredTargetZ = THREE.MathUtils.clamp(playerWorldZ * followStrength, -maxPanZ, maxPanZ) + 0.1;

      desiredPosX = desiredTargetX;
      desiredPosZ = desiredTargetZ + 8.2 * effectiveZoom + introOffset.current.z;
    }

    // Smoothly damp base camera follow position (never overwritten by shake)
    const dampLambda =
      world.phase === 'start' ? GAME_CONFIG.camera.titleDamp : GAME_CONFIG.camera.playDamp;
    basePosition.current.x = THREE.MathUtils.damp(basePosition.current.x, desiredPosX, dampLambda, dt);
    basePosition.current.y = THREE.MathUtils.damp(basePosition.current.y, desiredPosY, dampLambda, dt);
    basePosition.current.z = THREE.MathUtils.damp(basePosition.current.z, desiredPosZ, dampLambda, dt);

    // Exponential-decay trauma-based screen shake applied purely as a camera offset
    let shakeX = 0;
    let shakeY = 0;
    let shakeZ = 0;
    if (world.screenShake > 0 && shakeIntensity > 0) {
      const trauma = Math.min(GAME_CONFIG.screenShake.maxTrauma, world.screenShake);
      const mag = trauma * trauma * GAME_CONFIG.screenShake.positionAmplitude * shakeIntensity * 2.2;
      const noiseT = clock.getElapsedTime() * GAME_CONFIG.screenShake.noiseFrequency;
      shakeX = traumaNoise(noiseT, 1.3) * mag;
      shakeY = traumaNoise(noiseT, 7.9) * mag * 0.28;
      shakeZ = traumaNoise(noiseT, 13.7) * mag;
    }

    camera.position.set(
      basePosition.current.x + shakeX,
      basePosition.current.y + shakeY,
      basePosition.current.z + shakeZ
    );

    lookTarget.current.x = THREE.MathUtils.damp(lookTarget.current.x, desiredTargetX, dampLambda, dt);
    lookTarget.current.y = 0;
    lookTarget.current.z = THREE.MathUtils.damp(lookTarget.current.z, desiredTargetZ, dampLambda, dt);
    camera.lookAt(lookTarget.current);
  });

  return null;
}
