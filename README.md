# Prototype Vault

Local prototype browser for folders created by agents.

## Goal

An agent should only create a prototype folder. Prototype Vault scans configured roots, detects folders automatically, and gives a serious local UI for browsing, review, calendar, and relationship work.

## Stack

- Bun runtime and package manager
- Vite + React + TypeScript for the UI
- shadcn/ui primitives for controls
- Bun.serve for the API
- JSON local state under `.prototype-vault/`

## Run

```powershell
bun install
bun dev
```

Open `http://127.0.0.1:5173`.

API runs on `http://127.0.0.1:4137`.

Build and serve with the minimal Bun server:

```powershell
bun run build
bun start
```

## Prototype Contract

Minimum detected folder:

```text
my-prototype/
  metadata.json
  index.html
```

Optional:

```text
my-prototype/
  README.md
  prototype.json
  package.json
  src/
```

README metadata fields are discovered from simple `key: value` lines near the top:

```md
question: What are we trying to learn?
status: active
tags: workflow-tools, browser-ui
model: GPT-5
date: 2026-07-07
proof: proof/proof.png
```

For the agents-matrix archive, the canonical layout is:

```text
D:/DEV/agents-matrix/prototypes/<YYYY>/<MM>/<NNN>-<prototype-slug>/
  metadata.json
  README.md
  index.html
  styles.css
  app.js
  assets/
  proof/
```

## Local State

Prototype Vault does not write into prototype folders by default. Browser-only flags live here:

```text
.prototype-vault/state.json
```

Current flags:

- `favorite`
- `hidden`
- `review`
- `archiveCandidate`

## Config

Edit `prototype-vault.config.json`:

```json
{
  "roots": ["D:/DEV/agents-matrix/prototypes"],
  "prototypeServerBaseUrl": "http://127.0.0.1:4137/prototype"
}
```

## Checks

```powershell
bun run typecheck
bun run lint
bun test
bun run build
```

Or run the full repo health gate:

```powershell
bun run check
```

See `docs/MAINTENANCE.md` for repo health conventions and `docs/agents/` for agent workflow setup.
