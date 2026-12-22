import { useEffect, useMemo, useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { LEVELS } from '../../data/levels';
import { TILE_WALL, type GameWorld, type InputState } from '../../types/game';
import { createBiomeFloorTextures, createDungeonTextures, createSoftGlowTexture } from '../../utils/dungeonTextures';

interface DungeonArenaProps {
  worldRef: React.MutableRefObject<GameWorld>;
  inputRef: React.MutableRefObject<InputState>;
  levelIndex: number;
  onPrimaryClick: () => void;
  onSecondaryClick: () => void;
}

const WALL_URL = `${import.meta.env.BASE_URL}assets/wall_block.glb`;
const PILLAR_URL = `${import.meta.env.BASE_URL}assets/obsidian_pillar.glb`;
const CEILING_LIGHT_POOL = Array.from({ length: 16 }, (_, i) => i);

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

  const baseFloorRef = useRef<THREE.InstancedMesh>(null);
  const detailFloorRef = useRef<THREE.InstancedMesh>(null);
  const wallPartRefs = useRef<Array<THREE.InstancedMesh | null>>([]);
  const pillarPartRefs = useRef<Array<THREE.InstancedMesh | null>>([]);
  const bfsHighlightRef = useRef<THREE.InstancedMesh>(null);
  const torchLightsRef = useRef<Array<THREE.PointLight | null>>([]);
  const ceilingLightRefs = useRef<Array<THREE.PointLight | null>>([]);
  const textures = useMemo(() => createDungeonTextures(), []);
  const biomeFloor = useMemo(() => createBiomeFloorTextures(lvl.biome), [lvl.biome]);
  const softGlowTex = useMemo(() => createSoftGlowTexture(), []);

  useEffect(() => {
    return () => textures.dispose();
  }, [textures]);

  useEffect(() => {
    return () => biomeFloor.dispose();
  }, [biomeFloor]);

  useEffect(() => {
    return () => softGlowTex.dispose();
  }, [softGlowTex]);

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

  const { baseFloorCoords, detailFloorCoords, outerWalls, innerPillars } = useMemo(() => {
    const bCoords: Array<{ x: number; y: number; alt: boolean; rot: number }> = [];
    const dCoords: Array<{ x: number; y: number; alt: boolean; rot: number }> = [];
    const oWalls: Array<{ x: number; y: number }> = [];
    const iPillars: Array<{ x: number; y: number }> = [];

    for (let y = 0; y < rows; y++) {
      const line = lvl.map[y];
      for (let x = 0; x < cols; x++) {
        // Deterministic spatial hash so weathered/cracked/mossy tiles scatter naturally
        const hash = Math.abs((x * 73856093) ^ (y * 19349663) ^ (lvl.id * 83492791));
        const rot = (hash % 4) * (Math.PI / 2);
        const tile = { x, y, alt: (x + y) % 2 === 0, rot };
        if (hash % 100 < 36) dCoords.push(tile);
        else bCoords.push(tile);

        if (line[x] === '#') {
          const isEdge = x === 0 || x === cols - 1 || y === 0 || y === rows - 1;
          if (isEdge) oWalls.push({ x, y });
          else iPillars.push({ x, y });
        }
      }
    }
    return { baseFloorCoords: bCoords, detailFloorCoords: dCoords, outerWalls: oWalls, innerPillars: iPillars };
  }, [lvl, cols, rows]);

  useEffect(() => {
    if (baseFloorRef.current) {
      baseFloorCoords.forEach((tile, i) => {
        dummy.position.set(tile.x - cols / 2 + 0.5, -0.15, tile.y - rows / 2 + 0.5);
        dummy.scale.set(0.97, 0.3, 0.97);
        dummy.rotation.set(0, tile.rot, 0);
        dummy.updateMatrix();
        baseFloorRef.current!.setMatrixAt(i, dummy.matrix);
        tempColor.set(tile.alt ? theme.floorA : theme.floorB);
        baseFloorRef.current!.setColorAt(i, tempColor);
      });
      baseFloorRef.current.instanceMatrix.needsUpdate = true;
      if (baseFloorRef.current.instanceColor) baseFloorRef.current.instanceColor.needsUpdate = true;
    }

    if (detailFloorRef.current) {
      detailFloorCoords.forEach((tile, i) => {
        dummy.position.set(tile.x - cols / 2 + 0.5, -0.15, tile.y - rows / 2 + 0.5);
        dummy.scale.set(0.97, 0.3, 0.97);
        dummy.rotation.set(0, tile.rot, 0);
        dummy.updateMatrix();
        detailFloorRef.current!.setMatrixAt(i, dummy.matrix);
        tempColor.set(tile.alt ? theme.floorA : theme.floorB);
        detailFloorRef.current!.setColorAt(i, tempColor);
      });
      detailFloorRef.current.instanceMatrix.needsUpdate = true;
      if (detailFloorRef.current.instanceColor) detailFloorRef.current.instanceColor.needsUpdate = true;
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
  }, [baseFloorCoords, detailFloorCoords, outerWalls, innerPillars, cols, rows, theme, wallParts, pillarParts]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const world = worldRef.current;

    let extraLitIntensity = 0;
    for (let slot = 0; slot < CEILING_LIGHT_POOL.length; slot++) {
      const light = ceilingLightRefs.current[slot];
      if (light) light.intensity = 0;
    }

    // Update subtle dynamic ceiling lights 1-to-1 by permanently assigned lightSlot (fixed in place once uncovered)
    for (let i = 0; i < world.ceilingLights.length; i++) {
      const cl = world.ceilingLights[i];
      if (!cl || cl.intensity <= 0.001) continue;
      if (cl.lightSlot >= 0 && cl.lightSlot < CEILING_LIGHT_POOL.length) {
        const light = ceilingLightRefs.current[cl.lightSlot];
        if (!light) continue;
        const wx = cl.tx - cols / 2 + 0.5;
        const wz = cl.ty - rows / 2 + 0.5;
        const flicker = 19 + Math.sin(t * 5.2 + cl.lightSlot * 2.1) * 1.8 + Math.cos(t * 9.5 + cl.lightSlot) * 0.8;
        light.position.set(wx, 3.8, wz);
        light.intensity = flicker * cl.intensity;
      } else {
        extraLitIntensity += cl.intensity;
      }
    }

    const lanternExtra = Math.min(6, extraLitIntensity * 0.45);
    torchLightsRef.current.forEach((light, idx) => {
      if (light) {
        light.intensity = 16 + lanternExtra + Math.sin(t * 5.2 + idx * 1.9) * 1.8 + Math.cos(t * 9.5 + idx) * 0.85;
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
          dummy.position.set(tx - cols / 2 + 0.5, 0.025, ty - rows / 2 + 0.5);
          const pulse = 1.24 + Math.sin(t * 4.5 + (tx + ty) * 0.35) * 0.1;
          dummy.scale.set(pulse, pulse, 1);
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
    else if (e.button === 2) {
      inputRef.current.rightMouseHeld = true;
      onSecondaryClick();
    }
  };

  const cornerLanterns: Array<{ pos: [number, number, number]; lightOffset: [number, number, number] }> = [
    { pos: [-cols / 2 + 0.95, 0, -rows / 2 + 0.95], lightOffset: [1.1, 3.1, 1.1] },
    { pos: [cols / 2 - 0.95, 0, -rows / 2 + 0.95], lightOffset: [-1.1, 3.1, 1.1] },
    { pos: [-cols / 2 + 0.95, 0, rows / 2 - 0.95], lightOffset: [1.1, 3.1, -1.1] },
    { pos: [cols / 2 - 0.95, 0, rows / 2 - 0.95], lightOffset: [-1.1, 3.1, -1.1] },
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

      {/* Instanced Biome Base Floor Tiles */}
      <instancedMesh
        key={`floor-base-${lvl.id}-${lvl.biome}`}
        ref={baseFloorRef}
        args={[undefined, undefined, baseFloorCoords.length]}
        frustumCulled={false}
        receiveShadow
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial
          map={biomeFloor.baseMap}
          bumpMap={biomeFloor.baseBump}
          bumpScale={biomeFloor.bumpScale}
          roughness={biomeFloor.roughness}
          metalness={biomeFloor.metalness}
        />
      </instancedMesh>

      {/* Instanced Weathered/Cracked/Mossy Biome Detail Floor Tiles */}
      {detailFloorCoords.length > 0 && (
        <instancedMesh
          key={`floor-detail-${lvl.id}-${lvl.biome}`}
          ref={detailFloorRef}
          args={[undefined, undefined, detailFloorCoords.length]}
          frustumCulled={false}
          receiveShadow
        >
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial
            map={biomeFloor.detailMap}
            bumpMap={biomeFloor.detailBump}
            bumpScale={biomeFloor.bumpScale * 1.15}
            roughness={biomeFloor.roughness}
            metalness={biomeFloor.metalness}
          />
        </instancedMesh>
      )}

      {/* Instanced Blender HD Outer Dungeon Walls */}
      {wallParts.map((part, idx) => (
        <instancedMesh
          key={`wall-${idx}`}
          ref={(el) => {
            wallPartRefs.current[idx] = el;
          }}
          args={[part.geometry, part.material, outerWalls.length]}
          frustumCulled={false}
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
            frustumCulled={false}
            castShadow
            receiveShadow
          />
        ))}

      {/* Corner Wrought-Iron Dungeon Lanterns */}
      {cornerLanterns.map(({ pos, lightOffset }, idx) => (
        <group key={idx} position={pos}>
          {/* Forged Iron Post */}
          <mesh position={[0, 1.45, 0]}>
            <cylinderGeometry args={[0.075, 0.11, 2.0, 8]} />
            <meshStandardMaterial color="#1f2937" metalness={0.72} roughness={0.42} />
          </mesh>

          {/* Lantern Housing */}
          <group position={[0, 2.65, 0]}>
            {/* Bottom Iron Plinth */}
            <mesh position={[0, -0.34, 0]}>
              <cylinderGeometry args={[0.28, 0.2, 0.14, 6]} />
              <meshStandardMaterial color="#1e2433" metalness={0.78} roughness={0.35} />
            </mesh>

            {/* Warm Frosted Lantern Glass */}
            <mesh>
              <cylinderGeometry args={[0.2, 0.17, 0.54, 6]} />
              <meshStandardMaterial
                color={theme.torchColor}
                emissive={theme.torchColor}
                emissiveIntensity={1.25}
                roughness={0.28}
                transparent
                opacity={0.76}
              />
            </mesh>

            {/* Inner Flickering Flame Core */}
            <mesh position={[0, -0.02, 0]} scale={[0.7, 1.35, 0.7]}>
              <octahedronGeometry args={[0.11, 0]} />
              <meshBasicMaterial color="#fffbeb" toneMapped={false} />
            </mesh>

            {/* Soft Radial-Falloff Atmospheric Glow (replaces hard-edged sphere globe) */}
            <sprite scale={[1.15, 1.15, 1]}>
              <spriteMaterial
                map={softGlowTex}
                color={theme.torchColor}
                transparent
                opacity={0.26}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </sprite>

            {/* 4 Corner Iron Cage Struts */}
            {[0, 1, 2, 3].map((sIdx) => {
              const ang = (sIdx / 4) * Math.PI * 2 + Math.PI / 4;
              return (
                <mesh key={sIdx} position={[Math.cos(ang) * 0.21, 0, Math.sin(ang) * 0.21]}>
                  <cylinderGeometry args={[0.024, 0.024, 0.62, 6]} />
                  <meshStandardMaterial color="#111827" metalness={0.85} roughness={0.35} />
                </mesh>
              );
            })}

            {/* Domed Iron Cap & Finial */}
            <mesh position={[0, 0.38, 0]}>
              <coneGeometry args={[0.32, 0.28, 6]} />
              <meshStandardMaterial color="#1e2433" metalness={0.78} roughness={0.35} />
            </mesh>
            <mesh position={[0, 0.56, 0]}>
              <torusGeometry args={[0.07, 0.022, 6, 12]} />
              <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.3} />
            </mesh>
          </group>

          {/* Balanced Warm Playing-Field Lantern Light */}
          <pointLight
            ref={(el) => {
              torchLightsRef.current[idx] = el;
            }}
            position={lightOffset}
            color={theme.torchColor}
            intensity={16}
            distance={28}
            decay={1.45}
          />
        </group>
      ))}

      {/* Pre-compiled Overhead Ceiling PointLight Pool (always visible to avoid shader recompile lag) */}
      {CEILING_LIGHT_POOL.map((slot) => (
        <pointLight
          key={`ceiling-light-pool-${slot}`}
          ref={(el) => {
            ceilingLightRefs.current[slot] = el;
          }}
          position={[0, 3.8, 0]}
          color={theme.torchColor}
          intensity={0}
          distance={24}
          decay={1.25}
        />
      ))}

      {/* Soft Additive BFS Cornered Territory Glow (frustumCulled=false so zoom-in never hides it) */}
      <instancedMesh ref={bfsHighlightRef} args={[undefined, undefined, cols * rows]} frustumCulled={false}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial
          map={softGlowTex}
          color={theme.runeHex}
          transparent
          opacity={0.55}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </instancedMesh>
    </group>
  );
}

useGLTF.preload(WALL_URL);
useGLTF.preload(PILLAR_URL);
