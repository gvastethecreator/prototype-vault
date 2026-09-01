# Contributing

Prototype Vault accepts focused changes that preserve automatic disk discovery, local-only state, and the scanner as the source of truth.

1. Create a branch from `main`.
2. Run `bun install --frozen-lockfile --ignore-scripts`.
3. Keep scanner behavior in `src/server/scanner.ts` and add a focused scanner test when that behavior changes.
4. Run `bun run check`.
5. For UI changes, include current browser proof from an isolated prototype root and confirm the narrow viewport does not overflow.
6. Open a pull request describing the outcome, verification, and remaining limitations.

Do not include private prototype folders, personal workspace paths, `.prototype-vault` state, or scratch evidence.