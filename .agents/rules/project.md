# Project-Specific Guidelines

## Project Overview
- **Name:** Dragon Trap V2
- **Type:** 3D Isometric Puzzle Action Game (React + TypeScript + Vite + React Three Fiber)
- **Hosting:** GitHub Pages (`/dragon-trap-v2/`)
- **Obsidian Doc:** `DevVault/01_Projects/dragon-trap/dragon-trap.md`

## Local Commands
- Dev server: `npm run dev`
- Typecheck & build: `npx tsc --noEmit && npm run build`
- Production preview: `npm run preview`

## Project-Specific Notes
- Keep `.glb` assets in `public/assets/` optimized (Draco/meshopt) and loaded via `useGLTF` with `<Suspense>`.
- Use `InstancedMesh` for floor tiles, walls, and static dungeon geometry to maintain 60fps.
