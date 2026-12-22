import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { LEVELS } from '../../data/levels';
import type { GameWorld, PressurePlateEntity, RuneGateEntity } from '../../types/game';
import { createDungeonTextures, createSoftGlowTexture } from '../../utils/dungeonTextures';

interface PuzzleMechanicsLayerProps {
  worldRef: React.MutableRefObject<GameWorld>;
  levelIndex: number;
}

interface PlateMeshProps {
  worldRef: React.MutableRefObject<GameWorld>;
  plateIndex: number;
  initial: PressurePlateEntity;
  cols: number;
  rows: number;
  runeHex: string;
  wallMain: string;
  pillarA: string;
  pillarB: string;
  wallBump: THREE.CanvasTexture;
  softGlowTex: THREE.CanvasTexture;
}

function PressurePlateMesh({
  worldRef,
  plateIndex,
  initial,
  cols,
  rows,
  runeHex,
  wallMain,
  pillarA,
  pillarB,
  wallBump,
  softGlowTex,
}: PlateMeshProps) {
  const slabGroupRef = useRef<THREE.Group>(null);
  const runeMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const glowMatRef = useRef<THREE.MeshBasicMaterial>(null);

  const wx = initial.tx - cols / 2 + 0.5;
  const wz = initial.ty - rows / 2 + 0.5;

  useFrame(({ clock }) => {
    const pl = worldRef.current.pressurePlates[plateIndex];
    if (!pl) return;
    const t = clock.getElapsedTime();
    const p = pl.pressProgress;

    if (slabGroupRef.current) {
      slabGroupRef.current.position.y = THREE.MathUtils.lerp(0.065, 0.014, p);
    }
    if (runeMatRef.current) {
      const idlePulse = 0.65 + Math.sin(t * 3.4 + plateIndex * 1.4) * 0.25;
      runeMatRef.current.emissiveIntensity = THREE.MathUtils.lerp(idlePulse, 2.75, p);
    }
    if (glowMatRef.current) {
      const idleAlpha = 0.2 + Math.sin(t * 3.4 + plateIndex * 1.4) * 0.06;
      glowMatRef.current.opacity = THREE.MathUtils.lerp(idleAlpha, 0.65, p);
    }
  });

  const rivetOffsets: Array<[number, number]> = [
    [-0.36, -0.36],
    [0.36, -0.36],
    [-0.36, 0.36],
    [0.36, 0.36],
  ];

  return (
    <group position={[wx, 0, wz]}>
      {/* Carved Sandstone Outer Collar Frame */}
      <mesh position={[0, 0.025, 0]} receiveShadow castShadow>
        <boxGeometry args={[0.9, 0.05, 0.9]} />
        <meshStandardMaterial
          color={wallMain}
          bumpMap={wallBump}
          bumpScale={0.035}
          roughness={0.86}
          metalness={0.12}
        />
      </mesh>

      {/* 4 Forged Bronze Corner Rivets */}
      {rivetOffsets.map(([rx, rz], i) => (
        <mesh key={i} position={[rx, 0.062, rz]}>
          <cylinderGeometry args={[0.045, 0.058, 0.04, 6]} />
          <meshStandardMaterial color={pillarA} roughness={0.35} metalness={0.78} />
        </mesh>
      ))}

      {/* Depressing Inner Pressure Slab + Engraved Rune Inlay */}
      <group ref={slabGroupRef} position={[0, 0.065, 0]}>
        <mesh receiveShadow castShadow>
          <boxGeometry args={[0.7, 0.06, 0.7]} />
          <meshStandardMaterial
            color={pillarB}
            bumpMap={wallBump}
            bumpScale={0.03}
            roughness={0.74}
            metalness={0.22}
          />
        </mesh>

        {/* Inner Bronze Trim Ring */}
        <mesh position={[0, 0.032, 0]} rotation={[-Math.PI / 2, 0, Math.PI / 4]}>
          <ringGeometry args={[0.19, 0.25, 4]} />
          <meshStandardMaterial
            ref={runeMatRef}
            color={runeHex}
            emissive={runeHex}
            emissiveIntensity={0.8}
            roughness={0.25}
            metalness={0.6}
          />
        </mesh>

        {/* Center Sun Diamond */}
        <mesh position={[0, 0.034, 0]} rotation={[-Math.PI / 2, 0, Math.PI / 4]}>
          <planeGeometry args={[0.15, 0.15]} />
          <meshStandardMaterial
            color={runeHex}
            emissive={runeHex}
            emissiveIntensity={1.6}
            roughness={0.2}
          />
        </mesh>
      </group>

      {/* Soft Additive Golden Ground Glow */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.65, 1.65]} />
        <meshBasicMaterial
          ref={glowMatRef}
          map={softGlowTex}
          color={runeHex}
          transparent
          opacity={0.25}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

interface GateMeshProps {
  worldRef: React.MutableRefObject<GameWorld>;
  gateIndex: number;
  initial: RuneGateEntity;
  cols: number;
  rows: number;
  runeHex: string;
  wallMain: string;
  wallTop: string;
  pillarA: string;
  pillarB: string;
  wallBump: THREE.CanvasTexture;
}

function RuneGateMesh({
  worldRef,
  gateIndex,
  initial,
  cols,
  rows,
  runeHex,
  wallMain,
  wallTop,
  pillarA,
  pillarB,
  wallBump,
}: GateMeshProps) {
  const barrierRef = useRef<THREE.Group>(null);
  const sealMatRef = useRef<THREE.MeshStandardMaterial>(null);

  const wx = initial.tx - cols / 2 + 0.5;
  const wz = initial.ty - rows / 2 + 0.5;

  useFrame(({ clock }) => {
    const gate = worldRef.current.runeGates[gateIndex];
    if (!gate) return;
    const t = clock.getElapsedTime();
    const p = gate.openProgress;
    // Smooth ease-in-out sink into the floor
    const eased = p * p * (3 - 2 * p);

    if (barrierRef.current) {
      barrierRef.current.position.y = -eased * 1.15;
      barrierRef.current.visible = p < 0.99;
    }
    if (sealMatRef.current) {
      const pulse = 1.85 + Math.sin(t * 3.2 + gateIndex) * 0.45;
      sealMatRef.current.emissiveIntensity = pulse * (1 - eased);
    }
  });

  const barOffsets = [-0.28, -0.095, 0.095, 0.28];

  return (
    <group position={[wx, 0, wz]}>
      {/* Recessed Floor Gate Track Slot */}
      <mesh position={[0, 0.012, 0]} receiveShadow>
        <boxGeometry args={[0.26, 0.024, 0.92]} />
        <meshStandardMaterial color="#120d08" roughness={0.95} metalness={0.2} />
      </mesh>

      {/* North & South Sandstone Arch Jambs (remain standing when gate opens) */}
      {[-0.44, 0.44].map((jz, idx) => (
        <group key={idx} position={[0, 0, jz]}>
          <mesh position={[0, 0.54, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.42, 1.08, 0.14]} />
            <meshStandardMaterial
              color={wallMain}
              bumpMap={wallBump}
              bumpScale={0.04}
              roughness={0.85}
            />
          </mesh>
          <mesh position={[0, 1.11, 0]} castShadow>
            <boxGeometry args={[0.48, 0.08, 0.18]} />
            <meshStandardMaterial color={wallTop} roughness={0.78} />
          </mesh>
        </group>
      ))}

      {/* Retractable Forged-Bronze & Sandstone Rune Portcullis */}
      <group ref={barrierRef}>
        {/* Top & Bottom Bronze Crossbeams */}
        <mesh position={[0, 0.92, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.22, 0.14, 0.84]} />
          <meshStandardMaterial color={pillarB} roughness={0.42} metalness={0.72} />
        </mesh>
        <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.22, 0.14, 0.84]} />
          <meshStandardMaterial color={pillarB} roughness={0.42} metalness={0.72} />
        </mesh>

        {/* 4 Vertical Forged-Bronze Portcullis Bars */}
        {barOffsets.map((bz, idx) => (
          <mesh key={idx} position={[0, 0.54, bz]} castShadow receiveShadow>
            <cylinderGeometry args={[0.042, 0.048, 0.92, 8]} />
            <meshStandardMaterial color={pillarA} roughness={0.34} metalness={0.82} />
          </mesh>
        ))}

        {/* Central Carved Sandstone & Glowing Golden Seal Medallion */}
        <mesh position={[0, 0.54, 0]} castShadow>
          <boxGeometry args={[0.26, 0.34, 0.34]} />
          <meshStandardMaterial
            color={wallMain}
            bumpMap={wallBump}
            bumpScale={0.04}
            roughness={0.75}
            metalness={0.2}
          />
        </mesh>
        <mesh position={[0, 0.54, 0]} rotation={[0, 0, Math.PI / 4]}>
          <boxGeometry args={[0.29, 0.18, 0.18]} />
          <meshStandardMaterial
            ref={sealMatRef}
            color={runeHex}
            emissive={runeHex}
            emissiveIntensity={2.0}
            roughness={0.22}
            metalness={0.5}
          />
        </mesh>
      </group>
    </group>
  );
}

export function PuzzleMechanicsLayer({ worldRef, levelIndex }: PuzzleMechanicsLayerProps) {
  const lvl = LEVELS[levelIndex];
  const { cols, rows, theme } = lvl;
  const textures = useMemo(() => createDungeonTextures(), []);
  const softGlowTex = useMemo(() => createSoftGlowTexture(), []);

  useEffect(() => {
    return () => {
      textures.dispose();
      softGlowTex.dispose();
    };
  }, [textures, softGlowTex]);

  const plates = worldRef.current.pressurePlates;
  const gates = worldRef.current.runeGates;

  if (plates.length === 0 && gates.length === 0) return null;

  return (
    <group key={`puzzle-${levelIndex}`}>
      {plates.map((pl, idx) => (
        <PressurePlateMesh
          key={pl.id}
          worldRef={worldRef}
          plateIndex={idx}
          initial={pl}
          cols={cols}
          rows={rows}
          runeHex={theme.runeHex}
          wallMain={theme.wallMain}
          pillarA={theme.pillarA}
          pillarB={theme.pillarB}
          wallBump={textures.wallBump}
          softGlowTex={softGlowTex}
        />
      ))}

      {gates.map((g, idx) => (
        <RuneGateMesh
          key={g.id}
          worldRef={worldRef}
          gateIndex={idx}
          initial={g}
          cols={cols}
          rows={rows}
          runeHex={theme.runeHex}
          wallMain={theme.wallMain}
          wallTop={theme.wallTop}
          pillarA={theme.pillarA}
          pillarB={theme.pillarB}
          wallBump={textures.wallBump}
        />
      ))}
    </group>
  );
}
