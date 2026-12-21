import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import gsap from 'gsap';
import * as THREE from 'three';
import type { GameWorld } from '../../types/game';

interface CameraRigProps {
  worldRef: React.MutableRefObject<GameWorld>;
  levelIndex: number;
}

export function CameraRig({ worldRef, levelIndex }: CameraRigProps) {
  const { camera, size } = useThree();
  const introOffset = useRef({ y: 0, z: 0 });
  const lookTarget = useRef(new THREE.Vector3(0, 0, 0));

  useEffect(() => {
    introOffset.current = { y: 8, z: 6 };
    gsap.to(introOffset.current, {
      y: 0,
      z: 0,
      duration: 0.95,
      ease: 'power3.out',
    });
  }, [levelIndex]);

  useFrame(({ clock }, dt) => {
    const world = worldRef.current;
    const aspect = size.width / Math.max(1, size.height);
    // Keep the entire arena comfortably framed (scales cleanly for both 19x13 and 2x 37x25 secret courtyard)
    const zoomFactor = aspect < 1.35 ? Math.min(1.65, 1.35 / Math.max(0.6, aspect)) : 1.0;
    const boardScale = Math.max(world.cols / 19, world.rows / 13);

    let desiredPosX = 0;
    let desiredPosY = 22.0 * zoomFactor * boardScale + introOffset.current.y;
    let desiredPosZ = 8.2 * zoomFactor * boardScale + introOffset.current.z;

    if (world.phase === 'start') {
      // Slow cinematic AAA hero orbit framing the live 3D dungeon behind the title screen
      const t = clock.getElapsedTime() * 0.16;
      desiredPosX = Math.sin(t) * 5.8 * boardScale;
      desiredPosY = 14.5 * zoomFactor * boardScale;
      desiredPosZ = (14.5 * zoomFactor + Math.cos(t) * 2.2) * boardScale;
    }

    let shakeX = 0;
    let shakeY = 0;
    let shakeZ = 0;
    if (world.screenShake > 0) {
      const mag = world.screenShake * 0.36;
      shakeX = (Math.random() - 0.5) * mag;
      shakeY = (Math.random() - 0.5) * mag * 0.25;
      shakeZ = (Math.random() - 0.5) * mag;
    }

    const lerpRate = Math.min(1, dt * (world.phase === 'start' ? 2.5 : 8));
    camera.position.x = THREE.MathUtils.lerp(camera.position.x, desiredPosX, lerpRate) + shakeX;
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, desiredPosY, lerpRate) + shakeY;
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, desiredPosZ, lerpRate) + shakeZ;

    lookTarget.current.set(0, 0, world.phase === 'start' ? 0 : 0.1);
    camera.lookAt(lookTarget.current);
  });

  return null;
}
