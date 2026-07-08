READ D:\DEV\agents-matrix\AGENTS.md BEFORE ANYTHING (skip if missing).

# Prototype Vault

- Keep this repo simple: Bun + Vite + React + TypeScript + shadcn/ui.
- Source of truth is prototype folders on disk. Do not require manual registry files for discovery.
- Do not mutate prototype folders in v0. Store browser flags under `.prototype-vault/state.json`.
- Scanner behavior belongs in `src/server/scanner.ts`; UI-only assumptions must not replace scanner tests.
- Default root: `D:/DEV/agents-matrix/prototypes/categories`.
- Prefer shadcn primitives and local composition over custom component systems.
- Avoid Next.js, Electron, Tauri, database-first storage, auth, or remote sync unless explicitly requested.
- Verification for meaningful changes: `bun run typecheck`, `bun run lint`, `bun test`, and browser proof when UI changed.
- Default repo health gate: `bun run check`.
- UI changes need current screenshot proof under `output/` before calling them done.

## Agent skills

### Issue tracker

Issues and PRDs are tracked as local markdown under `.scratch/<feature-slug>/`; `.scratch/planning/` is reserved for durable execution plans. See `docs/agents/issue-tracker.md`.

### Triage labels

Use the canonical local labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, and `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context repo: read root `CONTEXT.md` when present, then relevant ADRs under `docs/adr/`. See `docs/agents/domain.md`.
