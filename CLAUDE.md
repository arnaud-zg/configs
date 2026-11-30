# @arnaud-zg/configs

Shareable dev-tooling configs (ESLint, Prettier, tsconfig, tsdown, Lefthook) published as one npm
package with subpath exports. Full docs: [README.md](./README.md) and [docs/](./docs/) (Diataxis:
tutorial, how-to, reference, explanation).

## Releasing

See [docs/how-to.md#release-a-new-version](./docs/how-to.md#release-a-new-version) for the exact
commands. Key constraint: `main` is protected by a Lefthook hook, so the version bump must happen on
a branch and go through a PR before tagging and `pnpm publish`. Don't try to bump/commit/tag
directly on `main`.

Every PR that changes what ships (anything in `files` of `package.json`, docs included) carries a
changeset: `pnpm changeset add --patch|--minor|--major @arnaud-zg/configs -m "<what changed>"`.
Releases are chosen by changesets, not commits: no changeset, nothing to release. A PR that ships
nothing uses `pnpm changeset add --empty`.

## Plugins and skills

Claude Code plugins and Agent Skills live in
[arnaud-zg/skills](https://github.com/arnaud-zg/skills), not here.

## Before committing

Run `pnpm typecheck && pnpm lint && pnpm lint:md && pnpm format:check && pnpm test`. All five must
pass.
