# Prototype Vault

- Stack: Bun + Vite + React + TypeScript + shadcn/ui.
- Prototype folders on disk are the source of truth. Do not require a manual registry.
- Do not mutate prototype folders in v0. Store browser flags under `.prototype-vault/state.json`.
- Scanner behavior belongs in `src/server/scanner.ts`. UI-only assumptions must not replace scanner tests.
- Prefer shadcn primitives and local composition over custom component systems.
- Avoid Next.js, Electron, Tauri, database-first storage, auth, or remote sync unless explicitly requested.
- Verification: `bun run typecheck`, `bun run lint`, `bun test`, and `bun run check`.
- UI changes need current screenshot proof under `output/` before calling them done.