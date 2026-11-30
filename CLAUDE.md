# @arnaud-zg/configs

Shareable dev-tooling configs (ESLint, Prettier, tsconfig, tsdown, Lefthook) published as one npm
package with subpath exports. Full docs: [README.md](./README.md) and [docs/](./docs/) (Diataxis:
tutorial, how-to, reference, explanation).

## Releasing

See [docs/how-to.md#release-a-new-version](./docs/how-to.md#release-a-new-version) for the exact
commands. Key constraint: `main` is protected by a Lefthook hook, so the version bump must happen on
a branch and go through a PR before tagging and `pnpm publish`. Don't try to bump/commit/tag
directly on `main`.

We use `commitsVersioning()` (see `shiplane.config.ts`): releases come from the commits on `main`,
never from a hand-written changeset. PRs are squash merged, so the PR title is the commit shiplane
reads, and it has to make sense as a changelog line. When the PR has something to release, title it
`feat` (minor) or `fix` (patch), with `!` for breaking; otherwise use `chore`, `docs`, `ci`, etc.

## Plugins and skills

Claude Code plugins and Agent Skills live in
[arnaud-zg/skills](https://github.com/arnaud-zg/skills), not here.

## Before committing

Run `pnpm typecheck && pnpm lint && pnpm lint:md && pnpm format:check && pnpm test`. All five must
pass.
