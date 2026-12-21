import { useEffect, useMemo, useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { LEVELS } from '../../data/levels';
import { TILE_WALL, type GameWorld, type InputState } from '../../types/game';
import { createDungeonTextures } from '../../utils/dungeonTextures';

interface DungeonArenaProps {
  worldRef: React.MutableRefObject<GameWorld>;
  inputRef: React.MutableRefObject<InputState>;
  levelIndex: number;
  onPrimaryClick: () => void;
  onSecondaryClick: () => void;
}

const WALL_URL = `${import.meta.env.BASE_URL}assets/wall_block.glb`;
const PILLAR_URL = `${import.meta.env.BASE_URL}assets/obsidian_pillar.glb`;

const dummy = new THREE.Object3D();
const tempColor = new THREE.Color();

interface ModelPart {
  geometry: THREE.BufferGeometry;
  material: THREE.MeshStandardMaterial;
}

export function DungeonArena({
  worldRef,
  inputRef,
  levelIndex,
  onPrimaryClick,
  onSecondaryClick,
}: DungeonArenaProps) {
  const lvl = LEVELS[levelIndex];
  const { cols, rows, theme } = lvl;

  const { scene: wallScene } = useGLTF(WALL_URL);
  const { scene: pillarScene } = useGLTF(PILLAR_URL);

  const floorRef = useRef<THREE.InstancedMesh>(null);
  const wallPartRefs = useRef<Array<THREE.InstancedMesh | null>>([]);
  const pillarPartRefs = useRef<Array<THREE.InstancedMesh | null>>([]);
  const bfsHighlightRef = useRef<THREE.InstancedMesh>(null);
  const torchLightsRef = useRef<Array<THREE.PointLight | null>>([]);
  const textures = useMemo(() => createDungeonTextures(), []);

  useEffect(() => {
    return () => textures.dispose();
  }, [textures]);

  const wallParts = useMemo<ModelPart[]>(() => {
    const res: ModelPart[] = [];
    wallScene.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        const mat = (mesh.material as THREE.MeshStandardMaterial).clone();
        const name = mat.name || '';
        if (name.includes('WallCap')) {
          mat.color.set(theme.wallTop);
        } else {
          mat.color.set(theme.wallMain);
          mat.bumpMap = textures.wallBump;
          mat.bumpScale = 0.05;
        }
        res.push({ geometry: mesh.geometry, material: mat });
      }
    });
    return res;
  }, [wallScene, theme.wallMain, theme.wallTop, textures.wallBump]);

  const pillarParts = useMemo<ModelPart[]>(() => {
    const res: ModelPart[] = [];
    pillarScene.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        const mat = (mesh.material as THREE.MeshStandardMaterial).clone();
        const name = mat.name || '';
        if (name.includes('RuneGlow')) {
          mat.color.set(theme.runeHex);
          mat.emissive.set(theme.runeHex);
          mat.emissiveIntensity = 1.9;
        } else if (name.includes('PillarTrim')) {
          mat.color.set(theme.pillarB);
        } else {
          mat.color.set(theme.pillarA);
        }
        res.push({ geometry: mesh.geometry, material: mat });
      }
    });
    return res;
  }, [pillarScene, theme.pillarA, theme.pillarB, theme.runeHex]);

  useEffect(() => {
    return () => {
      wallParts.forEach((p) => p.material.dispose());
      pillarParts.forEach((p) => p.material.dispose());
    };
  }, [wallParts, pillarParts]);

  const { floorCoords, outerWalls, innerPillars } = useMemo(() => {
    const fCoords: Array<{ x: number; y: number; alt: boolean }> = [];
    const oWalls: Array<{ x: number; y: number }> = [];
    const iPillars: Array<{ x: number; y: number }> = [];

    for (let y = 0; y < rows; y++) {
      const line = lvl.map[y];
      for (let x = 0; x < cols; x++) {
        fCoords.push({ x, y, alt: (x + y) % 2 === 0 });
        if (line[x] === '#') {
          const isEdge = x === 0 || x === cols - 1 || y === 0 || y === rows - 1;
          if (isEdge) oWalls.push({ x, y });
          else iPillars.push({ x, y });
        }
      }
    }
    return { floorCoords: fCoords, outerWalls: oWalls, innerPillars: iPillars };
  }, [lvl, cols, rows]);

  useEffect(() => {
    if (floorRef.current) {
      floorCoords.forEach((tile, i) => {
        dummy.position.set(tile.x - cols / 2 + 0.5, -0.15, tile.y - rows / 2 + 0.5);
        dummy.scale.set(0.97, 0.3, 0.97);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        floorRef.current!.setMatrixAt(i, dummy.matrix);
        tempColor.set(tile.alt ? theme.floorA : theme.floorB);
        floorRef.current!.setColorAt(i, tempColor);
      });
      floorRef.current.instanceMatrix.needsUpdate = true;
      if (floorRef.current.instanceColor) floorRef.current.instanceColor.needsUpdate = true;
    }

    wallParts.forEach((_, pIdx) => {
      const mesh = wallPartRefs.current[pIdx];
      if (!mesh) return;
      outerWalls.forEach((wall, i) => {
        dummy.position.set(wall.x - cols / 2 + 0.5, 0, wall.y - rows / 2 + 0.5);
        dummy.scale.set(1, 1, 1);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    });

    pillarParts.forEach((_, pIdx) => {
      const mesh = pillarPartRefs.current[pIdx];
      if (!mesh) return;
      innerPillars.forEach((pillar, i) => {
        dummy.position.set(pillar.x - cols / 2 + 0.5, 0, pillar.y - rows / 2 + 0.5);
        dummy.scale.set(1, 1, 1);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    });
  }, [floorCoords, outerWalls, innerPillars, cols, rows, theme, wallParts, pillarParts]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const world = worldRef.current;

    torchLightsRef.current.forEach((light, idx) => {
      if (light) {
        light.intensity = 5.5 + Math.sin(t * 7.5 + idx * 1.9) * 0.9 + Math.cos(t * 13 + idx) * 0.4;
      }
    });

    if (bfsHighlightRef.current) {
      const mesh = bfsHighlightRef.current;
      let idx = 0;
      const maxInstances = cols * rows;
      for (const d of world.dragons) {
        if (d.trapped || d.reachableCount > 14) continue;
        for (const key of d.reachableSet) {
          if (idx >= maxInstances) break;
          const [txStr, tyStr] = key.split(',');
          const tx = Number(txStr);
          const ty = Number(tyStr);
          if (world.grid[ty]?.[tx] === TILE_WALL) continue;
          dummy.position.set(tx - cols / 2 + 0.5, 0.015, ty - rows / 2 + 0.5);
          const pulse = 0.82 + Math.sin(t * 5) * 0.06;
          dummy.scale.set(pulse, 1, pulse);
          dummy.rotation.set(-Math.PI / 2, 0, 0);
          dummy.updateMatrix();
          mesh.setMatrixAt(idx, dummy.matrix);
          idx++;
        }
      }
      mesh.count = idx;
      mesh.instanceMatrix.needsUpdate = true;
    }
  });

  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    inputRef.current.pointerWorldX = e.point.x + cols / 2;
    inputRef.current.pointerWorldY = e.point.z + rows / 2;
    inputRef.current.pointerActive = true;
  };

  const handlePointerOut = () => {
    inputRef.current.pointerActive = false;
  };

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    inputRef.current.pointerWorldX = e.point.x + cols / 2;
    inputRef.current.pointerWorldY = e.point.z + rows / 2;
    inputRef.current.pointerActive = true;
    if (e.button === 0) onPrimaryClick();
    else if (e.button === 2) onSecondaryClick();
  };

  const cornerTorches: Array<[number, number, number]> = [
    [-cols / 2 + 0.8, 1.62, -rows / 2 + 0.8],
    [cols / 2 - 0.8, 1.62, -rows / 2 + 0.8],
    [-cols / 2 + 0.8, 1.62, rows / 2 - 0.8],
    [cols / 2 - 0.8, 1.62, rows / 2 - 0.8],
  ];

  return (
    <group>
      {/* Invisible interaction plane for crisp 3D-to-grid aiming */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.01, 0]}
        onPointerMove={handlePointerMove}
        onPointerOut={handlePointerOut}
        onPointerDown={handlePointerDown}
        onContextMenu={(e) => {
          e.stopPropagation();
          e.nativeEvent.preventDefault();
        }}
      >
        <planeGeometry args={[cols + 2, rows + 2]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* Deep under-floor plinth */}
      <mesh position={[0, -0.55, 0]} receiveShadow>
        <boxGeometry args={[cols + 0.8, 0.55, rows + 0.8]} />
        <meshStandardMaterial color="#0b0e17" roughness={0.95} metalness={0.1} />
      </mesh>

      {/* Instanced Checkerboard Stone Floor */}
      <instancedMesh ref={floorRef} args={[undefined, undefined, floorCoords.length]} receiveShadow>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial
          map={textures.floorMap}
          bumpMap={textures.floorBump}
          bumpScale={0.04}
          roughness={0.82}
          metalness={0.1}
        />
      </instancedMesh>

      {/* Instanced Blender HD Outer Dungeon Walls */}
      {wallParts.map((part, idx) => (
        <instancedMesh
          key={`wall-${idx}`}
          ref={(el) => {
            wallPartRefs.current[idx] = el;
          }}
          args={[part.geometry, part.material, outerWalls.length]}
          castShadow
          receiveShadow
        />
      ))}

      {/* Instanced Blender HD Obsidian Rune Pillars */}
      {innerPillars.length > 0 &&
        pillarParts.map((part, idx) => (
          <instancedMesh
            key={`pillar-${idx}`}
            ref={(el) => {
              pillarPartRefs.current[idx] = el;
            }}
            args={[part.geometry, part.material, innerPillars.length]}
            castShadow
            receiveShadow
          />
        ))}

      {/* Corner Torch Braziers */}
      {cornerTorches.map((pos, idx) => (
        <group key={idx} position={pos}>
          <mesh>
            <octahedronGeometry args={[0.2, 0]} />
            <meshStandardMaterial
              color={theme.torchColor}
              emissive={theme.torchColor}
              emissiveIntensity={2.2}
            />
          </mesh>
          <pointLight
            ref={(el) => {
              torchLightsRef.current[idx] = el;
            }}
            color={theme.torchColor}
            intensity={5.5}
            distance={11}
            decay={2}
          />
        </group>
      ))}

      {/* BFS Cornered Territory Glow */}
      <instancedMesh ref={bfsHighlightRef} args={[undefined, undefined, cols * rows]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial color={theme.runeHex} transparent opacity={0.22} depthWrite={false} />
      </instancedMesh>
    </group>
  );
}

useGLTF.preload(WALL_URL);
useGLTF.preload(PILLAR_URL);
