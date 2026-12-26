# Dragon Trap V3

A 3D isometric dark-fantasy puzzle-action game where you outmaneuver elemental dragons, shove chains of carved stone blocks, equip Silver Relics from the Armory, and seal every beast in stone.

- **Live Playable Demo (V3):** [https://timboslicedmg.github.io/dragon-trap-v3/](https://timboslicedmg.github.io/dragon-trap-v3/)
- **Previous Release: Dragon Trap V2 (First 3D R3F Build):** [TimboSliceDMG/dragon-trap-v2](https://github.com/TimboSliceDMG/dragon-trap-v2) · [Live V2 Demo](https://timboslicedmg.github.io/dragon-trap-v2/)
- **Original Prototype: Dragon Trap V1 (HTML5 Canvas):** [TimboSliceDMG/dragon-trap](https://github.com/TimboSliceDMG/dragon-trap)

## Tech Stack
- **Core:** React 19, TypeScript, Vite 8
- **3D & WebGL:** Three.js via `@react-three/fiber`, `@react-three/drei`, and `@react-three/postprocessing`
- **3D Pipeline:** Custom Blender HD poly `.glb` models (`knight`, `dragon`, `stone_block`, `wall_block`, `obsidian_pillar`) + procedural stone PBR maps, `<Environment>` IBL, `<ContactShadows>`, and `ACESFilmicToneMapping`
- **Styling & Motion:** Tailwind CSS v4, GSAP (`useGSAP()`), `lucide-react`
- **Audio:** Procedural Web Audio API SFX & 7-track lofi synthwave soundtrack with in-game jukebox
- **Hosting:** GitHub Pages (automated GitHub Actions workflow)

## Key Technical Highlights
- **60fps Instanced 3D Architecture:** Custom Blender `.glb` assets, floor slabs, dungeon walls, glowing obsidian rune pillars, movable stone blocks, sandstone pressure plates & Twin Gates, cornered BFS territory highlights, crystalline Ice Cube freeze pickups, multi-stage pickup & dragon charge-up VFX, 3D particles, and dash afterimages all render cleanly via R3F/Three.js driven from a mutable simulation ref (`useFrame`) with zero per-frame React re-renders.
- **Tactile Puzzle-Action Engine & Post-Processing:** Centralized `GAME_CONFIG` tuning, multi-iteration Circle-vs-AABB collision with corner-assist nudging, 3-block chain pushing, Hold Right-Click + WASD directional block dragging, Dash & Shove, hitstop freeze-frames, multi-octave trauma camera-offset shake, `<Bloom mipmapBlur />`, `<Vignette>`, and impact-reactive `<ChromaticAberration>`.
- **Armory & Skill Tree (4 Silver Relics):** Spend Chamber Stars (1★ = 1 SP) to unlock and equip **Silver Gauntlets** (double-block pull), **Silver Boots** (+10% speed & ice traction), **Silver Chestplate** (first-hit 3D shield ward), and **Tempest Amulet** (Double Dash).
- **Champion Profile & Interactive 3D Inspector:** Persistent leaderboard/co-op player name, Hero Class selector, and a zoomed-in 360° interactive `knight.glb` 3D Inspector with Armor Skin showcase.
- **3-Zone AAA HUD & Accessibility Comfort Controls:** Non-overlapping top HUD with a 300ms trailing ghost health bar, persistent **Screen Shake intensity** slider, **Flash Reduction** toggle, **Reduced Motion** toggle, and **Touch Controls (`AUTO / ON / OFF`)** mode with automatic `prefers-reduced-motion` support.
- **Real-Time BFS Territory Tracking & 5+1 Grand Chambers:** Continuously computes each dragon's reachable tiles via Breadth-First Search across 5 unified 37×25 handcrafted chambers (including pressure-plate Twin Gates in Chamber 3) plus the Secret Grand Courtyard unlocked by clearing Chamber 1 in 15 seconds or under.
- **16 Steam-Ready Achievements & 7-Track Jukebox:** Live slide-in achievement unlock popups, local personal bests, 3-star par times, and a 7-track lofi synthwave soundtrack.
- **Responsive Desktop & Mobile Touch Controls:** 3D floor-plane raycast aiming on desktop plus a zero-re-render floating virtual thumbstick and ergonomic Push/Pull/Dash action buttons with radial cooldown rings and haptics on mobile/tablet viewports.

## Local Setup
```bash
npm install
npm run dev
```

Build & verify production bundle:
```bash
npx tsc --noEmit
npm test
npm run build
npm run test:e2e
npm run preview
```

## Measured Results

Measured from `npm run build` (Vite 8.4.5, 2,820 modules, 627 ms):

| Asset | Raw Size | Gzip Size |
| --- | ---: | ---: |
| `dist/index.html` | 0.83 kB | 0.48 kB |
| `dist/assets/index-CWsZf3MI.css` | 99.87 kB | 13.50 kB |
| `dist/assets/index-DXs9MBUD.js` | 1,693.93 kB | 483.30 kB |

Verification baseline:
- **TypeScript:** `npx tsc --noEmit` with `@total-typescript/ts-reset` enabled (exit 0)
- **Unit & RTL tests:** 9 passed (`src/engine/gameEngine.test.ts`, `src/components/ui/HudBar.test.tsx`)
- **Playwright + axe-core:** 1 passed (`e2e/smoke.spec.ts`, `reducedMotion: 'reduce'`, WCAG 2.0/2.1 A/AA tags, 0 violations, 0 uncaught page errors after allowing viewport zoom/scaling in `index.html`)
