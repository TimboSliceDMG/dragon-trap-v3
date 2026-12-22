import { useEffect, useMemo, useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { LEVELS } from '../../data/levels';
import { TILE_BLOCK, type GameWorld } from '../../types/game';
import { createDungeonTextures } from '../../utils/dungeonTextures';

interface MovableBlocksProps {
  worldRef: React.MutableRefObject<GameWorld>;
  levelIndex: number;
}

const STONE_BLOCK_URL = `${import.meta.env.BASE_URL}assets/stone_block.glb`;
const MAX_BLOCKS = 1200;
const dummy = new THREE.Object3D();

interface ModelPart {
  geometry: THREE.BufferGeometry;
  material: THREE.MeshStandardMaterial;
}

export function MovableBlocks({ worldRef, levelIndex }: MovableBlocksProps) {
  const { scene } = useGLTF(STONE_BLOCK_URL);
  const partRefs = useRef<Array<THREE.InstancedMesh | null>>([]);
  const reticleGroupRef = useRef<THREE.Group>(null);
  const reticleMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const secondPullReticleRef = useRef<THREE.Group>(null);
  const arrowGroupRef = useRef<THREE.Group>(null);
  const lastGridVersionRef = useRef<number>(-1);
  const wasSlidingRef = useRef<boolean>(false);
  const textures = useMemo(() => createDungeonTextures(), []);
  const theme = LEVELS[levelIndex].theme;

  useEffect(() => {
    return () => textures.dispose();
  }, [textures]);

  const parts = useMemo<ModelPart[]>(() => {
    const result: ModelPart[] = [];
    scene.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        const srcMat = mesh.material as THREE.MeshStandardMaterial;
        const mat = srcMat.clone();
        const name = mat.name || '';
        if (name.includes('StoneMain')) {
          mat.color.set(theme.blockA);
          mat.bumpMap = textures.blockBump;
          mat.bumpScale = 0.04;
        } else if (name.includes('StoneTrim')) {
          mat.color.set(theme.blockB);
        } else if (name.includes('RuneInlay')) {
          mat.color.set(theme.runeHex);
          mat.emissive.set(theme.runeHex);
          mat.emissiveIntensity = 0.35;
        }
        result.push({ geometry: mesh.geometry, material: mat });
      }
    });
    return result;
  }, [scene, theme.blockA, theme.blockB, theme.runeHex, textures.blockBump]);

  useEffect(() => {
    return () => {
      parts.forEach((p) => p.material.dispose());
    };
  }, [parts]);

  useEffect(() => {
    lastGridVersionRef.current = -1;
    wasSlidingRef.current = false;
  }, [levelIndex, parts]);

  useFrame(({ clock }) => {
    const world = worldRef.current;
    const { cols, rows, grid, slidingBlocks } = world;
    const isSliding = slidingBlocks.length > 0;
    const needsMatrixRebuild =
      world.gridVersion !== lastGridVersionRef.current || isSliding || wasSlidingRef.current;

    if (needsMatrixRebuild) {
      lastGridVersionRef.current = world.gridVersion;
      wasSlidingRef.current = isSliding;
      let idx = 0;

      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          if (grid[y][x] !== TILE_BLOCK) continue;
          if (idx >= MAX_BLOCKS) break;

          let drawX = x;
          let drawY = y;
          let lift = 0;

          if (isSliding) {
            for (const sb of slidingBlocks) {
              if (sb.toX === x && sb.toY === y) {
                const p = Math.min(1, sb.progress);
                const ease = 1 - Math.pow(1 - p, 3);
                drawX = sb.fromX + (sb.toX - sb.fromX) * ease;
                drawY = sb.fromY + (sb.toY - sb.fromY) * ease;
                lift = Math.sin(p * Math.PI) * 0.08;
                break;
              }
            }
          }

          const wx = drawX - cols / 2 + 0.5;
          const wz = drawY - rows / 2 + 0.5;

          dummy.position.set(wx, lift, wz);
          dummy.scale.set(1, 1, 1);
          dummy.rotation.set(0, 0, 0);
          dummy.updateMatrix();

          for (let p = 0; p < parts.length; p++) {
            const im = partRefs.current[p];
            if (im) im.setMatrixAt(idx, dummy.matrix);
          }
          idx++;
        }
      }

      for (let p = 0; p < parts.length; p++) {
        const im = partRefs.current[p];
        if (im) {
          im.count = idx;
          im.instanceMatrix.needsUpdate = true;
        }
      }
    }

    // Update subtle target reticle & directional pip
    if (reticleGroupRef.current && reticleMatRef.current && arrowGroupRef.current) {
      const target = world.hoveredTarget;
      if (target && world.phase === 'playing') {
        const wx = target.tx - cols / 2 + 0.5;
        const wz = target.ty - rows / 2 + 0.5;
        const pulse = 1 + Math.sin(clock.getElapsedTime() * 6) * 0.025;
        reticleGroupRef.current.visible = true;
        reticleGroupRef.current.position.set(wx, 0.03, wz);
        reticleGroupRef.current.scale.set(pulse, 1, pulse);

        const color = target.canPush ? '#34d399' : target.canPull ? '#f5b841' : '#f43f5e';
        reticleMatRef.current.color.set(color);
        reticleMatRef.current.emissive.set(color);

        arrowGroupRef.current.visible = target.canPush;
        if (target.canPush) {
          const arrowDist = 0.68 + Math.sin(clock.getElapsedTime() * 8) * 0.05;
          arrowGroupRef.current.position.set(
            wx + target.dirX * arrowDist,
            0.94,
            wz + target.dirY * arrowDist
          );
          arrowGroupRef.current.rotation.y = Math.atan2(target.dirX, target.dirY);
        }

        if (secondPullReticleRef.current) {
          const showSecondPull = target.canPull && target.pullCount >= 2;
          secondPullReticleRef.current.visible = showSecondPull;
          if (showSecondPull) {
            secondPullReticleRef.current.position.set(wx + target.dirX, 0.035, wz + target.dirY);
            secondPullReticleRef.current.scale.set(pulse, 1, pulse);
          }
        }
      } else {
        reticleGroupRef.current.visible = false;
        arrowGroupRef.current.visible = false;
        if (secondPullReticleRef.current) secondPullReticleRef.current.visible = false;
      }
    }
  });

  return (
    <group>
      {/* Instanced Blender HD Stone Blocks (one InstancedMesh per material primitive) */}
      {parts.map((part, idx) => (
        <instancedMesh
          key={idx}
          ref={(el) => {
            partRefs.current[idx] = el;
          }}
          args={[part.geometry, part.material, MAX_BLOCKS]}
          frustumCulled={false}
          castShadow
          receiveShadow
        />
      ))}

      {/* Subtle Floor Rim Highlight for Targeted Block */}
      <group ref={reticleGroupRef} visible={false}>
        <mesh rotation={[-Math.PI / 2, 0, Math.PI / 4]}>
          <ringGeometry args={[0.62, 0.70, 4]} />
          <meshStandardMaterial
            ref={reticleMatRef}
            color="#34d399"
            emissive="#34d399"
            emissiveIntensity={0.65}
            transparent
            opacity={0.42}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* Second-block silver rim highlight when Silver Gauntlets can pull 2 blocks */}
      <group ref={secondPullReticleRef} visible={false}>
        <mesh rotation={[-Math.PI / 2, 0, Math.PI / 4]}>
          <ringGeometry args={[0.58, 0.68, 4]} />
          <meshStandardMaterial
            color="#e2e8f0"
            emissive="#94a3b8"
            emissiveIntensity={0.85}
            transparent
            opacity={0.55}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* Subtle Push Direction Chevron */}
      <group ref={arrowGroupRef} visible={false}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.10, 0.22, 4]} />
          <meshStandardMaterial
            color="#34d399"
            emissive="#34d399"
            emissiveIntensity={0.9}
            transparent
            opacity={0.68}
          />
        </mesh>
      </group>
    </group>
  );
}

useGLTF.preload(STONE_BLOCK_URL);
