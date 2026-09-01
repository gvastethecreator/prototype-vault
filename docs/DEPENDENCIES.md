# Dependencies

Prototype Vault uses Bun for both the runtime and the package manager. The API calls `Bun.serve`, `Bun.file`, and `Bun.spawn`.

`package.json` and `bun.lock` are the source of truth for versions. Keep the lockfile committed.

## Install

```powershell
bun install --frozen-lockfile --ignore-scripts
```

## Check and audit

```powershell
bun outdated
bun audit
bun run check
```

Add a dependency only when it replaces real complexity. Avoid framework swaps unless they are explicitly requested.