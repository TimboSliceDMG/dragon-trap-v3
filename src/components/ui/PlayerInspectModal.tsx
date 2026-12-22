import { Suspense, useMemo, useRef, useState } from 'react';
import { useGSAP } from '@gsap/react';
import { ContactShadows, Environment, Lightformer, OrbitControls, useGLTF } from '@react-three/drei';
import { Canvas, useFrame } from '@react-three/fiber';
import gsap from 'gsap';
import { Check, Lock, Palette, RotateCw, Shield, Sparkles, User, X } from 'lucide-react';
import * as THREE from 'three';
import { KNIGHT_SKINS, PLAYER_HEROES, type HeroId, type SkinId } from '../../data/playerProfiles';
import type { PlayerProfile } from '../../hooks/usePlayerProfile';

interface PlayerInspectModalProps {
  open: boolean;
  profile: PlayerProfile;
  displayName: string;
  equippedRelicCount: number;
  reduceMotion?: boolean;
  onClose: () => void;
  onChangeName: (name: string) => void;
  onSelectHero: (heroId: HeroId) => void;
  onSelectSkin: (skinId: SkinId) => void;
}

const KNIGHT_URL = `${import.meta.env.BASE_URL}assets/knight.glb`;

const RARITY_BADGE: Record<'common' | 'rare' | 'epic' | 'legendary', string> = {
  common: 'bg-slate-700/80 text-slate-200 border-slate-500/60',
  rare: 'bg-sky-500/20 text-sky-300 border-sky-400/50',
  epic: 'bg-violet-500/20 text-violet-300 border-violet-400/50',
  legendary: 'bg-amber-500/20 text-amber-300 border-amber-400/60',
};

function InspectKnightModel() {
  const { scene } = useGLTF(KNIGHT_URL);
  const pedestalRef = useRef<THREE.Group>(null);

  const clonedModel = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    return clone;
  }, [scene]);

  useFrame(({ clock }) => {
    if (pedestalRef.current) {
      // Gentle idle breathing bob
      pedestalRef.current.position.y = Math.sin(clock.getElapsedTime() * 2.1) * 0.025;
    }
  });

  return (
    <group position={[0, -0.62, 0]}>
      <group ref={pedestalRef}>
        <primitive object={clonedModel} scale={1.25} dispose={null} />
      </group>

      {/* Carved Stone Display Plinth */}
      <mesh position={[0, -0.1, 0]} receiveShadow>
        <cylinderGeometry args={[0.88, 1.02, 0.2, 24]} />
        <meshStandardMaterial color="#1e2433" metalness={0.35} roughness={0.68} />
      </mesh>
      <mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.74, 0.82, 36]} />
        <meshBasicMaterial color="#f59e0b" transparent opacity={0.45} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

export function PlayerInspectModal({
  open,
  profile,
  displayName,
  equippedRelicCount,
  reduceMotion = false,
  onClose,
  onChangeName,
  onSelectHero,
  onSelectSkin,
}: PlayerInspectModalProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const [previewNote, setPreviewNote] = useState<string | null>(null);

  useGSAP(
    () => {
      if (open && cardRef.current && !reduceMotion) {
        gsap.fromTo(
          cardRef.current,
          { opacity: 0, y: 20, scale: 0.96 },
          { opacity: 1, y: 0, scale: 1, duration: 0.34, ease: 'power3.out' }
        );
      }
    },
    { dependencies: [open, reduceMotion] }
  );

  if (!open) return null;

  const activeHero = PLAYER_HEROES.find((h) => h.id === profile.heroId) ?? PLAYER_HEROES[0];

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/84 backdrop-blur-md flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        ref={cardRef}
        onClick={(e) => e.stopPropagation()}
        className="bg-gradient-to-b from-[#151c2e] to-[#0b0f1a] border border-slate-600/70 rounded-3xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-[0_28px_90px_rgba(0,0,0,0.92)]"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-800/90">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-300 via-amber-500 to-orange-700 flex items-center justify-center shadow-[0_0_16px_rgba(245,184,65,0.35)]">
              <User className="w-4.5 h-4.5 text-slate-950" />
            </div>
            <div>
              <h2 className="font-fantasy text-base sm:text-lg font-extrabold text-amber-200 tracking-wide leading-tight">
                CHAMPION INSPECTOR
              </h2>
              <p className="text-[11px] text-slate-400">
                Drag to orbit 360° · Scroll to zoom · Customize profile &amp; skins
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Champion Inspector"
            className="p-2 rounded-xl bg-slate-800/80 border border-slate-700 text-slate-300 hover:text-white hover:bg-slate-700 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body: Left 3D Stage + Right Profile / Skin Panel */}
        <div className="grid grid-cols-1 md:grid-cols-12 flex-1 overflow-y-auto">
          {/* Interactive Zoomed-In 3D Viewer */}
          <div className="md:col-span-6 relative min-h-[300px] sm:min-h-[380px] bg-gradient-to-b from-[#11182a] via-[#0c111f] to-[#080b13] border-b md:border-b-0 md:border-r border-slate-800/90">
            <Canvas
              dpr={[1, 1.5]}
              shadows
              camera={{ fov: 32, position: [0.55, 1.05, 4.1], near: 0.1, far: 30 }}
              gl={{
                antialias: true,
                powerPreference: 'high-performance',
                toneMapping: THREE.ACESFilmicToneMapping,
                toneMappingExposure: 1.05,
              }}
            >
              <color attach="background" args={['#0b101d']} />
              <ambientLight intensity={0.48} color="#cbd5e1" />
              <directionalLight
                position={[3, 5, 4]}
                intensity={2.0}
                color="#fff7ed"
                castShadow
                shadow-bias={-0.0015}
                shadow-normalBias={0.03}
              />
              <directionalLight position={[-4, 3, -3]} intensity={1.1} color="#60a5fa" />
              <pointLight position={[0, 1.6, 2.2]} intensity={2.8} distance={7} color="#ffcf87" />

              <Environment resolution={64} frames={1} environmentIntensity={0.65}>
                <Lightformer
                  form="rect"
                  intensity={1.5}
                  color="#fff7ed"
                  position={[0, 5, 3]}
                  rotation={[Math.PI / 3, 0, 0]}
                  scale={[8, 6, 1]}
                />
                <Lightformer
                  form="ring"
                  intensity={1.1}
                  color="#f59e0b"
                  position={[-4, 2, -2]}
                  rotation={[0, Math.PI / 2, 0]}
                  scale={5}
                />
              </Environment>

              <Suspense fallback={null}>
                <InspectKnightModel />
                <ContactShadows
                  position={[0, -0.44, 0]}
                  opacity={0.55}
                  scale={4.5}
                  blur={2.1}
                  far={2.5}
                  resolution={256}
                  color="#02040a"
                />
              </Suspense>

              <OrbitControls
                enablePan={false}
                minDistance={2.2}
                maxDistance={6.0}
                minPolarAngle={Math.PI * 0.2}
                maxPolarAngle={Math.PI * 0.56}
                autoRotate={autoRotate && !reduceMotion}
                autoRotateSpeed={1.6}
                target={[0, 0.02, 0]}
              />
            </Canvas>

            {/* Viewer Top-Left Nameplate */}
            <div className="pointer-events-none absolute top-3 left-3 bg-[#0b101d]/85 backdrop-blur-md border border-slate-700/70 rounded-xl px-3 py-1.5">
              <div className="text-xs font-extrabold text-amber-200 leading-tight">{displayName}</div>
              <div className="text-[10px] text-slate-400 flex items-center gap-1.5">
                <span>{activeHero.name}</span>
                <span>•</span>
                <span className="text-sky-300 inline-flex items-center gap-0.5">
                  <Shield className="w-2.5 h-2.5" /> {equippedRelicCount}/4 Relics
                </span>
              </div>
            </div>

            {/* Auto-Rotate Toggle */}
            <button
              type="button"
              onClick={() => setAutoRotate((prev) => !prev)}
              className={`absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border backdrop-blur-md transition-colors cursor-pointer ${
                autoRotate
                  ? 'bg-amber-500/20 border-amber-400/55 text-amber-200'
                  : 'bg-slate-900/80 border-slate-700/80 text-slate-400 hover:text-slate-200'
              }`}
            >
              <RotateCw className={`w-3 h-3 ${autoRotate ? 'animate-spin' : ''}`} style={{ animationDuration: '6s' }} />
              {autoRotate ? 'Spinning' : 'Paused'}
            </button>
          </div>

          {/* Right Panel: Leaderboard Name, Hero Selector & Skin Selector */}
          <div className="md:col-span-6 p-5 flex flex-col gap-4 overflow-y-auto">
            {/* Player Name (Leaderboards & Multiplayer) */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="inspect-player-name" className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-300">
                  Leaderboard &amp; Multiplayer Name
                </label>
                <span className="text-[10px] text-slate-500 font-mono">{profile.name.length}/18</span>
              </div>
              <input
                id="inspect-player-name"
                type="text"
                maxLength={18}
                value={profile.name}
                onChange={(e) => onChangeName(e.target.value)}
                placeholder="Enter Knight Name..."
                className="w-full px-3.5 py-2 rounded-xl bg-[#090d18] border border-slate-700/85 focus:border-amber-400/80 focus:outline-none text-sm font-semibold text-white placeholder:text-slate-500 transition-colors"
              />
              <p className="text-[10px] text-slate-400 mt-1">
                Saved locally for upcoming Steam Leaderboards &amp; Co-op Multiplayer lobbies.
              </p>
            </div>

            {/* Hero / Class Selector */}
            <div>
              <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-300 mb-2">
                Champion Class
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                {PLAYER_HEROES.map((hero) => {
                  const selected = profile.heroId === hero.id;
                  return (
                    <button
                      type="button"
                      key={hero.id}
                      onClick={() => {
                        if (hero.available) {
                          onSelectHero(hero.id);
                          setPreviewNote(null);
                        } else {
                          setPreviewNote(`${hero.name} is coming soon in a future update!`);
                        }
                      }}
                      className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-left transition-all cursor-pointer ${
                        selected
                          ? 'bg-amber-500/15 border-amber-400/70 text-amber-100'
                          : hero.available
                            ? 'bg-slate-900/75 border-slate-700/75 text-slate-200 hover:border-slate-500'
                            : 'bg-slate-900/45 border-slate-800/80 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold flex items-center gap-1.5">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: hero.accent }}
                          />
                          <span className="truncate">{hero.name}</span>
                        </div>
                        <div className="text-[10px] text-slate-400 truncate">{hero.role}</div>
                      </div>
                      {selected ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-300 shrink-0">
                          <Check className="w-3 h-3" /> Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-800/90 border border-slate-700 text-slate-400 shrink-0">
                          <Lock className="w-2.5 h-2.5" /> Coming Soon
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Skin Selector */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-300 flex items-center gap-1.5">
                  <Palette className="w-3.5 h-3.5 text-amber-300" />
                  Armor Skins
                </span>
                <span className="text-[10px] text-slate-400">1 / {KNIGHT_SKINS.length} Available</span>
              </div>

              <div className="grid grid-cols-1 gap-2">
                {KNIGHT_SKINS.map((skin) => {
                  const selected = profile.skinId === skin.id;
                  return (
                    <button
                      type="button"
                      key={skin.id}
                      onClick={() => {
                        if (skin.available) {
                          onSelectSkin(skin.id);
                          setPreviewNote(null);
                        } else {
                          setPreviewNote(`${skin.name} — ${skin.description}`);
                        }
                      }}
                      className={`flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl border text-left transition-all cursor-pointer ${
                        selected
                          ? 'bg-amber-500/15 border-amber-400/75 shadow-[0_0_16px_rgba(245,184,65,0.16)]'
                          : skin.available
                            ? 'bg-slate-900/75 border-slate-700/75 hover:border-slate-500'
                            : 'bg-slate-900/45 border-slate-800/80 opacity-80 hover:opacity-100 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className="w-7 h-7 rounded-lg border border-white/20 shrink-0 shadow-inner"
                          style={{
                            background: `linear-gradient(135deg, ${skin.swatchPrimary} 0%, ${skin.swatchSecondary} 100%)`,
                          }}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-slate-100 truncate">{skin.name}</span>
                            <span
                              className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border ${RARITY_BADGE[skin.rarity]}`}
                            >
                              {skin.rarity}
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-400 truncate">{skin.description}</div>
                        </div>
                      </div>

                      {selected ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-300 shrink-0">
                          <Check className="w-3.5 h-3.5" /> Equipped
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-800/90 border border-slate-700 text-slate-400 shrink-0">
                          <Lock className="w-2.5 h-2.5" /> Soon
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {previewNote && (
                <div className="mt-2.5 flex items-center gap-2 px-3 py-2 rounded-xl bg-violet-500/12 border border-violet-400/35 text-[11px] text-violet-200">
                  <Sparkles className="w-3.5 h-3.5 text-violet-300 shrink-0" />
                  <span>{previewNote}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
