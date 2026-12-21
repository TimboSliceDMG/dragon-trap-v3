import { useEffect, useMemo, useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { GameWorld } from '../../types/game';

interface PlayerKnightProps {
  worldRef: React.MutableRefObject<GameWorld>;
}

const KNIGHT_URL = `${import.meta.env.BASE_URL}assets/knight.glb`;
const MAX_TRAILS = 16;
const dummy = new THREE.Object3D();

export function PlayerKnight({ worldRef }: PlayerKnightProps) {
  const { scene } = useGLTF(KNIGHT_URL);
  const groupRef = useRef<THREE.Group>(null);
  const modelRef = useRef<THREE.Group>(null);
  const auraRef = useRef<THREE.Mesh>(null);
  const trailRef = useRef<THREE.InstancedMesh>(null);

  const knightScene = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });
    return clone;
  }, [scene]);

  useEffect(() => {
    return () => {
      knightScene.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const m = child as THREE.Mesh;
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
        }
      });
    };
  }, [knightScene]);

  useFrame(({ clock }) => {
    const world = worldRef.current;
    const { player, cols, rows } = world;
    const group = groupRef.current;
    if (!group) return;

    const wx = player.x - cols / 2;
    const wz = player.y - rows / 2;
    const bob = Math.abs(Math.sin(player.walkPhase)) * 0.08;

    group.position.set(wx, bob, wz);
    group.rotation.y = -player.angle + Math.PI / 2;
    group.visible = player.invulnTimer <= 0 || Math.floor(clock.getElapsedTime() * 18) % 2 === 0;

    if (modelRef.current) {
      const targetTilt = player.dashTimer > 0 ? 0.34 : Math.sin(player.walkPhase) * 0.05;
      modelRef.current.rotation.x = THREE.MathUtils.lerp(modelRef.current.rotation.x, targetTilt, 0.24);
    }

    if (auraRef.current) {
      const mat = auraRef.current.material as THREE.MeshBasicMaterial;
      if (world.speedBoostTimer > 0) {
        auraRef.current.visible = true;
        mat.color.set('#facc15');
      } else if (player.slowTimer > 0) {
        auraRef.current.visible = true;
        mat.color.set('#38bdf8');
      } else if (player.dashTimer > 0) {
        auraRef.current.visible = true;
        mat.color.set('#22d3ee');
      } else {
        auraRef.current.visible = false;
      }
      auraRef.current.rotation.z = clock.getElapsedTime() * 3;
    }

    if (trailRef.current) {
      const count = Math.min(MAX_TRAILS, world.dashTrails.length);
      for (let i = 0; i < count; i++) {
        const tr = world.dashTrails[i];
        const s = Math.max(0.05, tr.life * 0.52);
        dummy.position.set(tr.x - cols / 2, 0.45, tr.y - rows / 2);
        dummy.scale.set(s, s * 1.4, s);
        dummy.rotation.set(0, -tr.angle + Math.PI / 2, 0);
        dummy.updateMatrix();
        trailRef.current.setMatrixAt(i, dummy.matrix);
      }
      trailRef.current.count = count;
      trailRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <>
      <group ref={groupRef}>
        <group ref={modelRef} scale={0.96}>
          <primitive object={knightScene} />
        </group>

        <mesh ref={auraRef} position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
          <ringGeometry args={[0.36, 0.52, 24]} />
          <meshBasicMaterial color="#facc15" transparent opacity={0.78} side={THREE.DoubleSide} />
        </mesh>
      </group>

      <instancedMesh ref={trailRef} args={[undefined, undefined, MAX_TRAILS]}>
        <capsuleGeometry args={[0.22, 0.35, 4, 8]} />
        <meshBasicMaterial color="#38bdf8" transparent opacity={0.38} depthWrite={false} />
      </instancedMesh>
    </>
  );
}

useGLTF.preload(KNIGHT_URL);
