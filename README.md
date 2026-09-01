<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://shieldcn.dev/header/document.svg?title=Prototype+Vault&subtitle=Find+every+prototype.+Keep+every+boundary.&logo=archive&theme=purple&align=center&mode=dark" />
    <img alt="Prototype Vault — find every prototype and keep every boundary" src="https://shieldcn.dev/header/document.svg?title=Prototype+Vault&subtitle=Find+every+prototype.+Keep+every+boundary.&logo=archive&theme=purple&align=center&mode=light" />
  </picture>
</p>

<p align="center">
  <a href="https://github.com/gvastethecreator/prototype-vault/actions/workflows/ci.yml"><img alt="CI status" src="https://shieldcn.dev/github/ci/gvastethecreator/prototype-vault.svg?workflow=ci&branch=main&variant=secondary&size=xs" /></a>
  <a href="https://gvastethecreator.github.io/prototype-vault/"><img alt="Project site" src="https://shieldcn.dev/badge/site-field%20notes-5b4b8a.svg?logo=githubpages&variant=branded&size=xs" /></a>
  <a href="https://bun.sh/"><img alt="Bun 1.3.14" src="https://shieldcn.dev/badge/Bun-1.3.14-14151a.svg?logo=bun&variant=secondary&size=xs" /></a>
  <a href="#local-state"><img alt="Local-first" src="https://shieldcn.dev/badge/data-local--first-2f855a.svg?variant=secondary&size=xs" /></a>
  <a href="LICENSE"><img alt="MIT license" src="https://shieldcn.dev/github/license/gvastethecreator/prototype-vault.svg?variant=secondary&size=xs" /></a>
</p>

Local prototype browser for folders created by agents.

[Project site](https://gvastethecreator.github.io/prototype-vault/) · [Run locally](#run) · [Contributing](CONTRIBUTING.md)

## Goal

An agent should only create a prototype folder. Prototype Vault scans configured roots, detects folders automatically, and gives a local UI for browsing, review, calendar, and relationship work.

## Product tour

These captures use four English test prototypes under an isolated scratch root. They contain no personal workspace data.

| Live preview | Calendar |
| --- | --- |
| ![Prototype Vault preview with auto-discovered tree, live prototype, and inspector](docs/assets/screenshots/preview.png) | ![Prototype Vault calendar grouping prototypes by recorded date](docs/assets/screenshots/calendar.png) |
| **Review queue** | **Relationship graph** |
| ![Prototype Vault review queue separating missing proof, review flags, and stale candidates](docs/assets/screenshots/review.png) | ![Prototype Vault relationship map connecting prototypes by category, tag, model, status, and proximity](docs/assets/screenshots/graph.png) |

## Stack

- Bun 1.3.14 runtime and package manager (intentional; the API uses `Bun.serve`, `Bun.file`, and `Bun.spawn`)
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

The API runs on `http://127.0.0.1:4137`.

Build and serve with the minimal Bun server:

```powershell
bun run build
bun start
```

## Prototype contract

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

A typical archive layout:

```text
prototypes/<YYYY>/<MM>/<NNN>-<prototype-slug>/
  metadata.json
  README.md
  index.html
  styles.css
  app.js
  assets/
  proof/
```

## Local state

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
  "roots": ["./prototypes"],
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

See [dependency notes](docs/DEPENDENCIES.md) for lockfile and audit commands.

## Support

If Prototype Vault helps your local workflow, you can support continued maintenance through [GitHub Sponsors](https://github.com/sponsors/gvastethecreator) or [Ko-fi](https://ko-fi.com/gvaste).