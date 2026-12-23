# AGENTS.md: TimboMakes V2 Stack Engineering & Game Feel Rules

> **Purpose:** Reference guide for AI coding agents (Antigravity, Cursor, etc.) working on React + TypeScript, Vite, Tailwind CSS, Three.js / R3F, GSAP, Web Audio API, and Blender projects. Enforce these standards on every feature, refactor, and polish pass.

---

## 1. Tech Stack Overview
- **Core:** React + TypeScript (strict), Vite
- **Styling & UI:** Tailwind CSS, GSAP (`useGSAP()`, `gsap.timeline()`)
- **3D & Games:** Three.js, React Three Fiber (R3F), `@react-three/drei`, `@react-three/postprocessing`
- **Audio:** Web Audio API (zero-dependency procedural SFX & spatial audio)
- **Assets:** Blender → `.glb` (Draco/Meshopt + ORM-packed PBR textures)

---

## 2. Three.js / R3F Architecture & Performance
- **Zero React Re-Renders in `useFrame()`:** Mutate refs directly inside `useFrame`. Never call `setState` inside the render loop. Always clamp `delta` (`Math.min(delta, 0.05)`) to prevent tunneling on tab switches.
- **Instancing & Pooling:** Use `THREE.InstancedMesh` or object pooling for bullets, particles, debris, foliage, and floating numbers to minimize draw calls and prevent GC stutters.
- **Resource Cleanup:** Dispose manually created geometries, materials, and textures on unmount. Use `dispose={null}` when sharing assets across instances.
- **Config-First Tuning:** Centralize all game-feel constants (hitstop ms, shake trauma, coyote time, jump buffer, gravity, damping) in a single typed `GAME_CONFIG` object (`src/data/`) so they can be tuned easily without hunting through components.
- **Finite State Machines (FSM):** Manage character, enemy, and UI flows via explicit typed state unions (`'idle' | 'running' | 'attacking' | 'hit' | 'dead'`), not tangled boolean flags.

---

## 3. AAA Game Feel & "Juice" Standards
- **Hitstop (Impact Freeze):** Multiply `delta` by a global `timeScale` ref (set to `0` for `50-100ms` on heavy impacts) while keeping camera shake and UI animations unscaled.
- **Trauma-Based Screen Shake:** Apply exponential-decay trauma shake using Perlin/simplex noise to the **camera offset** (never overwrite the base follow position).
- **Camera Rig:** Use `THREE.MathUtils.damp` or drei `CameraControls` for smooth follow and directional look-ahead.
- **Input Forgiveness (The 3Cs):** Track `coyoteTimer` (`100-150ms` after leaving a ledge) and `jumpBufferTimer` (`100-150ms` before landing) using refs in `useFrame`. Support variable jump height (cut upward velocity on early release) and subtle apex gravity reduction.
- **Hit Feedback:** Trigger a brief solid-white emissive hit flash (`4 frames`), directional knockback impulse with friction decay, and micro-particles on every hit/landing.

---

## 4. Blender → R3F Visual & Post-Processing Pipeline
- **GLTF Pipeline:** Expect `.glb` models with Draco/Meshopt compression and KTX2/WebP textures. Load via `useGLTF` with `.preload()`.
- **PBR Channel Packing:** Use ORM-packed textures (R = Ambient Occlusion, G = Roughness, B = Metallic) alongside Albedo and Normal maps.
- **Lighting & Grounding:** Always include drei `<Environment>` (HDRI or `<Lightformer>` panels) for IBL reflections and `<ContactShadows>` to ground objects without expensive shadow maps.
- **Post-Processing:** Use `@react-three/postprocessing` with `<Bloom mipmapBlur luminanceThreshold={1.0} />`, `ACESFilmicToneMapping`, and `toneMapped={false}` on intentional emissives. Add `<fogExp2>` for depth cues, subtle `<Vignette>`, and brief `<ChromaticAberration>` spikes on heavy hits/boosts.
- **Custom Shaders:** Prefer lightweight `ShaderMaterial` or `onBeforeCompile` hooks for Fresnel rim glow, dissolve transitions, and hit flashes.

---

## 5. Web Audio API Standards
- **AudioContext Lifecycle:** Resume a suspended `AudioContext` on the first user gesture. Route all audio through a `Master GainNode` → `DynamicsCompressorNode` to prevent clipping.
- **Layered Procedural SFX:** Build impacts from a pitch-swept sine/triangle `OscillatorNode` (low-end thump) layered with a bandpass-filtered white-noise `AudioBuffer` (sharp transient), shaped with `exponentialRampToValueAtTime`.
- **Anti-Fatigue & 3D Audio:** Apply `±10%` random `playbackRate` / frequency jitter on repeated footsteps, hits, and UI ticks. Use `HRTF` `PannerNode` tied to the camera listener for directional 3D audio.
- **Ducking:** Briefly duck background music gain during critical SFX, explosions, or pause overlays.

---

## 6. React, Tailwind CSS & GSAP UI/UX Polish
- **GSAP Lifecycle:** Wrap all GSAP animations in `useGSAP()` for automatic React cleanup. Choreograph intros, transitions, and modals with `gsap.timeline()` using `power3.out`, `power4.out`, or `back.out(1.4)` easing (never linear).
- **GPU-Only & Non-Blocking HUD:** Set `pointer-events-none` on full-screen HUD wrappers (`pointer-events-auto` on interactive controls). Animate only `transform` and `opacity`.
- **Diegetic & Trailing Feedback:** Use drei `<Html transform occlude>` for diegetic world-space UI, and include a delayed "ghost/trailing" bar behind health/progress meters that drains `300ms` after primary value drops.
- **Accessibility:** Respect `prefers-reduced-motion` in GSAP timelines and provide toggles/sliders for **Screen Shake intensity** and **Flash reduction**.
- **Copy & Punctuation Discipline (Strict):** NEVER use em-dashes (`\u2014`), en-dashes (`\u2013`), or double-dash (`--`) prose punctuation in any UI copy, strings, comments, docs, or markdown. Always use commas, periods, colons, parentheses, or a single standard hyphen (`-`) instead.

---

## 7. Verification & Anti-Hallucination Check (Strict)
- **Anti-Hallucination & Grounding Check:** Always verify file paths, symbol names, exports, package versions, DB schemas, env vars, and external API signatures from actual files or tools before referencing them. Never claim a typecheck, test, build, or visual check passed without running it in the current turn, and explicitly flag unknowns instead of guessing or fabricating placeholders.

---

## 8. Agent Update Log
*(Append project-specific decisions, tuned `GAME_CONFIG` values, asset paths, or new conventions below.)*

- **2026-12-21:** Completed V2 Stack Engineering & Game Feel upgrade pass (`npx tsc --noEmit` + `npm run build` verified):
  - Created centralized `GAME_CONFIG` in `src/data/gameConfig.ts` covering simulation `maxDelta` (`0.05s`), hitstop (`heavyImpactSec: 0.065`, `chainPushSec: 0.035`), trauma screen shake amplitudes/decay, camera damping (`playDamp: 6.5`, `titleDamp: 2.5`), post-processing (`bloomIntensity: 0.45`, `bloomLuminanceThreshold: 1.0`, `chromaticAberrationMax: 0.0026`), and accessibility defaults.
  - Upgraded `CameraRig.tsx` to clamp `delta`, damp `basePosition` via `THREE.MathUtils.damp`, and apply smooth multi-octave trauma noise purely as a camera offset.
  - Added `ACESFilmicToneMapping`, `<fogExp2>`, procedural drei `<Environment>` (`<Lightformer>` panels), `<ContactShadows>`, and `@react-three/postprocessing` (`ScenePostProcessing.tsx`: `<Bloom mipmapBlur />`, `<Vignette>`, and impact-driven `<ChromaticAberration>`).
  - Migrated all GSAP animations (`CameraRig`, `GameModals`, `AchievementsModal`, `ArmoryModal`) to `useGSAP()` with `prefers-reduced-motion` support, and added `AccessibilityMenu` (`useAccessibilitySettings.ts`) with persistent **Screen Shake intensity** slider and **Flash Reduction** toggle.
- **2026-12-21:** Tuned bloom, player/dragon light radius, and Firefox WebGL performance:
  - Tightened `GAME_CONFIG.postProcessing` (`bloomLuminanceThreshold: 1.35`, `bloomIntensity: 0.26`, `bloomRadius: 0.42`, `bloomLevels: 4`) so bloom only catches intentional high emissives, not floor/character lights.
  - Tightened `PlayerKnight` floor glow (`2.9 → 1.85`, opacity `0.065 → 0.045`) + pointLight (`intensity: 1.05`, `distance: 6.0`, `decay: 1.8`) and `DragonsLayer` floor glow (`3.2 → 1.9`, opacity `0.08 → 0.045`) + eye emissive (`2.4 → 1.35`).
  - Optimized Firefox fill-rate: `dpr={[1, 1.5]}`, `antialias: false` on default framebuffer (composer active), `enableNormalPass={false}`, `Environment resolution={64}`, `ContactShadows resolution={128}`, and `Bloom levels={4}`.
- **2026-12-21:** Upgraded mobile/tablet `TouchControls.tsx`:
  - Zero-re-render floating thumbstick (direct GPU `translate3d` ref mutation, `14%` deadzone with smooth re-normalized response, directional glow arc, safe reset on `lostpointercapture`/`blur`).
  - Ergonomic thumb-arc action cluster (`PUSH` primary anchor + `PULL` with Silver Gauntlets `×2` badge + `DASH` with live SVG radial cooldown ring & Tempest Amulet charge badge) with tactile press states and `navigator.vibrate` haptics.
  - Added `Touch Controls (AUTO / ON / OFF)` override in `AccessibilityMenu` and auto-hid the desktop controls footer whenever touch controls are active so they never overlap.
- **2026-12-21:** 3-Zone AAA HUD Redesign & Full Accessibility Wiring:
  - Redesigned `HudBar.tsx` into 3 non-overlapping zones: Top-Left Vitals & Dash (with `300ms` trailing ghost health bar), Top-Center Mission Telemetry (`Sealed`, `Area`, `Time / Par`), and Top-Right Armory & Utility Dock; moved toasts and buff pills cleanly below the HUD so nothing overlaps.
  - Fixed `useAccessibilitySettings.ts` + `AccessibilityMenu.tsx` so OS `prefers-reduced-motion` only seeds initial defaults and NEVER locks/disables the user's Screen Shake slider or toggles; linked `shakeIntensity`, `reduceFlashes`, and `reduceMotion` end-to-end across `CameraRig`, `ScenePostProcessing`, `PlayerKnight`, `DragonsLayer`, and all GSAP modals.
- **2026-12-21:** Expanded Achievements from 10 → 16 (`src/data/achievements.ts`, `src/engine/gameEngine.ts`):
  - Added 6 Armory & Silver Relic achievements (`relic_forged`, `iron_grip`, `silver_aegis`, `tempest_dancer`, `frost_strider`, `silver_knight`) with live unlock triggers wired into skill unlocks, 2-block pulls, shield blocks, double dashes, and Ice Biome clears.
- **2026-12-21:** Title Screen Champion Selector, Name Input & 3D Player Inspector (`playerProfiles.ts`, `usePlayerProfile.ts`, `PlayerInspectModal.tsx`):
  - Added Champion Profile card on the Title Screen with persistent Leaderboard/Multiplayer name input (`dragon_trap_player_profile_v2`), Hero Class selector (`Stoneguard Knight` active + 2 Coming Soon slots), and an **Inspect 3D & Skins** button.
  - Built `PlayerInspectModal.tsx` with a dedicated zoomed-in interactive 3D R3F viewer (`knight.glb`, `OrbitControls`, `<Environment>`, `<ContactShadows>`, auto-rotate toggle) and an Armor Skin Selector (`Ironbound Classic` equipped + 4 Coming Soon skins).
  - Guarded keyboard hotkeys in `App.tsx` while typing inside inputs so name entry never triggers gameplay shortcuts.
- **2026-12-21:** Hold Right-Click WASD Dragging, Ice Cube Freeze Pickup & Title Screen CTA Polish:
  - Added `rightMouseHeld` to `InputState` (`types/game.ts`, `DungeonArena.tsx`, `App.tsx`) and continuous directional drag-pulling in `gameEngine.ts` so holding Right-Click while pressing `WASD` drags an adjacent stone block in that direction cleanly (with `pointerup` and `blur` release guards).
  - Redesigned the `freeze` pickup in `PickupsLayer.tsx` (and its collection burst icon) into a translucent crystalline **Ice Cube** (glossy outer box, frosted inner core, crisp `EdgesGeometry` ice rim, trapped air bubbles, and 3D tumble rotation).
  - Cleaned up the Title Screen in `GameModals.tsx`: removed the `"Inspect 3D & Skins"` pill badge from the Champion Profile header, moved `"Inspect 3D & Skins"` into the main Inspect button beside `"Enter Chamber"`, removed the extra `>` chevron from `"Enter Chamber"`, and added consistent `type="button"`, `active:scale-[0.98]`, and `focus-visible` rings across all modal buttons.
- **2026-12-21:** Promoted build to **Dragon Trap V3** (`TimboSliceDMG/dragon-trap-v3`, keeping V2 live & intact):
  - Audited all UI components and data copy for production readiness; updated title/version/Edition III metadata, fixed `py-0.2` → `py-0.5` rarity badge padding in `PlayerInspectModal.tsx`, unified `"Chamber 1"` copy, removed leftover `"2×"` jargon from level/achievement descriptions, and updated Vite `base` to `/dragon-trap-v3/`.
