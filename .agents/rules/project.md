# Project-Specific Guidelines

## Project Overview
- **Name:** Dragon Trap V3
- **Type:** 3D Isometric Puzzle Action Game (React + TypeScript + Vite + React Three Fiber)
- **Hosting:** GitHub Pages (`/dragon-trap-v3/`)
- **Obsidian Doc:** `DevVault/01_Projects/dragon-trap/dragon-trap.md`

## Local Commands
- Dev server: `npm run dev`
- Typecheck & build: `npx tsc --noEmit && npm run build`
- Production preview: `npm run preview`

## Project-Specific Notes
- Follow root `AGENTS.md` for V2 stack engineering, R3F performance, AAA game feel, Web Audio, and GSAP UI/UX rules, and log tuned `GAME_CONFIG` values / architecture decisions in its **Agent Update Log**.
- **Anti-Hallucination & Grounding Check (Strict):** Verify all file paths, symbols, package versions, schemas, env vars, and API signatures against actual files or tools before referencing them; never claim tests, builds, or visual checks passed without running them in the current turn; state unknowns explicitly instead of guessing.
- Never use em-dashes, en-dashes, or double-dash prose punctuation in any UI copy, strings, comments, or documentation. Use commas, periods, colons, parentheses, or a single hyphen (`-`) instead.
- Keep `.glb` assets in `public/assets/` optimized (Draco/meshopt) and loaded via `useGLTF` with `<Suspense>`.
- Use `InstancedMesh` for floor tiles, walls, and static dungeon geometry to maintain 60fps.
