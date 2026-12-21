# Dragon Trap V2

A 3D isometric dark-fantasy puzzle-action game where you outmaneuver elemental dragons, shove chains of carved stone blocks, and seal every beast in stone.

- **Live Playable Demo:** [https://timboslicedmg.github.io/dragon-trap-v2/](https://timboslicedmg.github.io/dragon-trap-v2/)
- **Original V1 Prototype (HTML5 Canvas):** [TimboSliceDMG/dragon-trap](https://github.com/TimboSliceDMG/dragon-trap)

## Tech Stack
- **Core:** React 19, TypeScript, Vite 8
- **3D & WebGL:** Three.js via `@react-three/fiber` and `@react-three/drei`
- **3D Pipeline:** Custom Blender HD poly `.glb` models (`knight`, `dragon`, `stone_block`, `wall_block`, `obsidian_pillar`) + procedural stone PBR maps
- **Styling & Motion:** Tailwind CSS v4, GSAP, `lucide-react`
- **Audio:** Procedural Web Audio API SFX & 7-track lofi synthwave soundtrack with in-game jukebox
- **Hosting:** GitHub Pages (automated GitHub Actions workflow)

## Key Technical Highlights
- **60fps Instanced 3D Architecture:** Custom Blender `.glb` assets, floor slabs, dungeon walls, glowing obsidian rune pillars, movable stone blocks, cornered BFS territory highlights, misty frost freeze VFX, 3D particles, elemental projectiles, pickups, and dash afterimages all render cleanly via R3F/Three.js driven from a mutable simulation ref (`useFrame`) with zero per-frame React re-renders.
- **Tactile Puzzle-Action Engine:** Multi-iteration Circle-vs-AABB collision with orthogonal corner-assist nudging, 3-block chain pushing, block pulling, Dash & Shove, hitstop freeze-frames, and directional camera shake.
- **Real-Time BFS Territory Tracking:** Continuously computes each dragon's reachable tiles via Breadth-First Search, highlighting shrinking territory in 3D and sealing dragons in golden rune cages when reduced to 1 tile.
- **5 Core Chambers + Secret 2× Grand Courtyard:** Per-level scaled elemental dragon AI with telegraphed attacks, 3-star par times, and a secret chamber unlocked by clearing Chamber 1 in 15 seconds or under.
- **Cinematic Title Screen, Jukebox & Achievements:** Orbiting 3D title camera, 7-track lofi synthwave jukebox, local personal bests, and 10 Steam-ready achievements with live unlock popups.
- **Responsive Desktop & Touch Controls:** 3D floor-plane raycast aiming on desktop plus a virtual thumbstick and Push/Pull/Dash action buttons on mobile viewports.

## Local Setup
```bash
npm install
npm run dev
```

Build & verify production bundle:
```bash
npx tsc --noEmit && npm run build
npm run preview
```
