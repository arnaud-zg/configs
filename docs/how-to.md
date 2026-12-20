[🏠 Home](../README.md) · [🚀 Tutorial](./tutorial.md) · **🛠️ How-to** ·
[📖 Reference](./reference.md) · [💡 Explanation](./explanation.md)

# 🛠️ How-to guides

Task recipes. See [Reference](./reference.md) for the full peer-dependency list.

## Lint React code

Use `/react` instead of the base config: it adds React, React Hooks, and JSX accessibility rules.

```sh
pnpm add -D eslint-plugin-react eslint-plugin-jsx-a11y eslint-plugin-react-hooks
```

```js
// eslint.config.mjs
import base from "@arnaud-zg/configs/eslint/react";
```

Pair with `tsconfig/react.json` or a Vite/Storybook/Vitest variant (see
[Reference](./reference.md#tsconfig-variants)).

## Pick a tsconfig variant

- Plain Node → `node.json` (add `-vitest` for tests)
- React web → `react.json`, or `react-vite.json` if bundling with Vite (add `-storybook` / `-vitest`
  as needed)
- React Native → `react-native.json` (same `-storybook` / `-vitest` suffixes)
- Library that emits `.d.ts` → `internal-package.json`

```json
// tsconfig.json
{
  "extends": "@arnaud-zg/configs/tsconfig/react-vite.json",
  "compilerOptions": { "outDir": "dist" },
  "include": ["src"]
}
```

## Configure a library build with tsdown

```sh
pnpm add -D tsdown typescript
```

```ts
// tsdown.config.ts
import { defineLibraryConfig } from "@arnaud-zg/configs/tsdown";

export default defineLibraryConfig({ entry: ["src/index.ts"] });
```

Any `tsdown` option besides `entry` is an optional override. If your package hand-maintains its own
multi-subpath `exports` map, add `exports: false` so the build doesn't overwrite it.

## Add Git hooks with Lefthook

⚠️ Lefthook runs shell commands on every commit/push. Read
[`lefthook/lefthook.yml`](../lefthook/lefthook.yml) in full before wiring it in, and pin the exact
`@arnaud-zg/configs` version you install (see
[README](../README.md#-security-know-what-youre-installing)). Open an issue if anything in there
isn't clear.

```sh
pnpm add -D lefthook prettier @commitlint/cli @commitlint/config-conventional
```

```yaml
# lefthook.yml
extends:
  - node_modules/@arnaud-zg/configs/lefthook/lefthook.yml
```

```js
// commitlint.config.mjs
import base from "@arnaud-zg/configs/commitlint";

export default base;
```

Add `"prepare": "lefthook install"` to `package.json` so hooks install on `pnpm install`. Declare
only what you're adding on top of the shared base (protect-`main`, Prettier formatting); `extends`
merges the rest in. The shared `commit-msg` hook shells out to `pnpm exec commitlint --edit`, which
is why it needs its own config. See [Enforce Conventional Commits](#enforce-conventional-commits).

## Enforce Conventional Commits

`@arnaud-zg/configs/commitlint` extends `@commitlint/config-conventional` and additionally requires
a scope (`type(scope): subject`, e.g. `feat(eslint): add a new rule`), matching what the shared
Lefthook `commit-msg` hook expects.

```sh
pnpm add -D @commitlint/cli @commitlint/config-conventional
```

```js
// commitlint.config.mjs
import base from "@arnaud-zg/configs/commitlint";

export default base;
```

To use plain `@commitlint/config-conventional` instead (scope optional), extend that directly rather
than this package's preset.

## Lint Markdown

```sh
pnpm add -D remark-cli remark-preset-lint-recommended
```

```js
// .remarkrc.mjs
import base from "@arnaud-zg/configs/remark";

export default base;
```

```sh
remark . --frail --quiet
```

`--frail` makes warnings fail the run (not just errors); `--quiet` silences per-file "no issues
found" info messages. A `.remarkignore` (`node_modules`, build output, etc.) keeps generated files
out of the run.

This lints Markdown content only, no `--output`/fix mode. Some findings (missing final newline,
spacing) get fixed just by running Prettier; others, like undefined link references, are content
issues Prettier can't resolve on its own (see `CHANGELOG.md`'s `<!--lint disable-->` comment).
Formatting `.md` files is Prettier's job, already covered if you set up
`@arnaud-zg/configs/prettier` (see [Tutorial](./tutorial.md#4-add-prettier)).

## Lint docs with frontmatter or task lists

Use `/remark/docs` instead of the base config if your Markdown has YAML frontmatter (docs sites,
ADRs, blog posts) or GFM task-list checkboxes (`- [ ]`): it adds support for both, so they don't get
misflagged for bad indentation or undefined link references.

```sh
pnpm add -D remark-frontmatter remark-gfm
```

```js
// .remarkrc.mjs
import base from "@arnaud-zg/configs/remark/docs";

export default base;
```

Claude Code plugin repositories need it for exactly that reason: `SKILL.md` and agent files start
with YAML frontmatter that the base config misreads as an indented list.
[arnaud-zg/skills](https://github.com/arnaud-zg/skills) uses it.

## Score libraries with the maturity game

[maturity-score](https://www.npmjs.com/package/maturity-score) shows how far each library is from
being ready to adopt. The levels come from here, so every repository scores by the same rules.

```sh
pnpm add -D maturity-score @maturity-score/changesets @maturity-score/git @maturity-score/github \
  @maturity-score/npm
```

```js
// maturity-score.config.mjs
import library from "@arnaud-zg/configs/maturity-score/library.json" with { type: "json" };
import * as changesets from "@maturity-score/changesets";
import { git } from "@maturity-score/git";
import * as github from "@maturity-score/github";
import * as npm from "@maturity-score/npm";
import { badgeSvg, defineGame, leaderboard, levelsFrom, workspacePackages } from "maturity-score";

export default defineGame({
  subjects: workspacePackages(),
  levels: levelsFrom(library, { ...changesets, ...github, ...npm }),
  outputs: [badgeSvg(), leaderboard()],
  versionControl: git(),
});
```

`levelsFrom` needs a maturity-score release after `0.6.0`. `versionControl` is needed: two quests
read the release tags, and two ask GitHub about the remote. Your repository keeps what is its own,
such as the packages to score. To change a level, a quest or a threshold, edit
[`maturity-score/library.json`](../maturity-score/library.json) here and release. What each quest
asks: [Reference](./reference.md#maturity-game-for-libraries).

## Run this repo's own tests

For people working on `@arnaud-zg/configs` itself:

```sh
pnpm install
pnpm typecheck && pnpm lint && pnpm lint:md && pnpm format:check && pnpm test
```

## Release a new version

[shiplane](https://www.npmjs.com/package/shiplane) releases the package from the commits on `main`.
You never write a changeset, nor edit a version, a changelog or a tag by hand.

```sh
pnpm release     # opens the release PR; once merged, run it again to tag and publish
```

### 1. Title the PR

PRs are squash merged, so each PR title becomes one commit on `main`, read as a Conventional Commit,
so it has to make sense as a changelog line. When the PR has something to release, start it with
`feat` or `fix`; otherwise use `chore`, `docs`, `ci` and the like:

| PR title                       | Bump                              |
| ------------------------------ | --------------------------------- |
| `feat(eslint): add a rule`     | minor                             |
| `fix(tsconfig): widen include` | patch                             |
| `feat!: drop Node 20`          | major (minor while below `1.0.0`) |

Each `feat` or `fix` title becomes one line in `CHANGELOG.md` and the GitHub release, linking its PR
and thanking its author (`@changesets/changelog-github`). Any commit since the last version releases
the package, so with only `chore` or `docs` commits pending, `pnpm release` still offers a patch:
skip it until a `feat` or `fix` lands.

### 2. Release

```sh
pnpm release
```

`pnpm release` runs `shiplane`, which takes the next step each time you run it:

| State                     | What it does                                                                     |
| ------------------------- | -------------------------------------------------------------------------------- |
| Commits since the version | Opens the release PR: bumps `package.json`, writes `CHANGELOG.md`                |
| Release PR open           | Waits for you to squash merge it; `main` is protected, so versions land via a PR |
| Merged, not yet published | Tags `v<version>`, creates the GitHub release, dispatches `ship.yml`             |

`.github/workflows/ship.yml` builds and publishes to npm with provenance through npm trusted
publishing, so no npm token is stored anywhere. `pnpm release` follows that run until it ends
(`watch: true`). Once it ships, every PR in the version, and each issue it relates to, gets a
comment saying which version it shipped in (`releaseComments()`). Every step is safe to repeat: fix
whatever stopped it and run `pnpm release` again.

Before releasing, pick the command by what you need. They need `gh auth login`:

| To…                                           | Run                       | Writes                                            |
| --------------------------------------------- | ------------------------- | ------------------------------------------------- |
| see where the package stands                  | `pnpm shiplane status`    | nothing                                           |
| check the config, sign-ins and `ship.yml` pin | `pnpm shiplane doctor`    | each fix you accept, and ended GitHub deployments |
| see every command a release would run         | `pnpm shiplane --dry-run` | nothing                                           |

When `status` says GitHub still shows a deployment in progress that ended, run `doctor` to record
it.

The config is `shiplane.config.ts` at the root, with `shiplane.unit.yml` naming the root package a
`published-package`. `commitsVersioning()` turns the commits into changesets for the release PR,
which is why `.changeset/config.json` and `@changesets/cli` stay. `tag: "single"` keeps the existing
`v<version>` tags.

### Update shiplane

1. Set `shiplane` and every `@shiplane/*` package in `package.json` to the same exact version: each
   plugin accepts only the `shiplane` it was released with.
2. Run `pnpm install`, then `pnpm typecheck` to check `shiplane.config.ts` against the new version.
3. Run `pnpm shiplane doctor` and accept the new `ship.yml` pin, so CI ships with the version you
   installed.
4. Run `pnpm shiplane status` to confirm it still reads the release path.

## Use these configs across a repository

To give another repository the same tooling, add the package and every peer at once, then point each
tool at its subpath. [arnaud-zg/skills](https://github.com/arnaud-zg/skills) is set up exactly this
way.

```sh
pnpm add -D @arnaud-zg/configs prettier @ianvs/prettier-plugin-sort-imports \
  prettier-plugin-packagejson eslint @eslint/js typescript-eslint eslint-config-prettier typescript \
  remark-cli remark-preset-lint-recommended remark-frontmatter remark-gfm lefthook @commitlint/cli \
  @commitlint/config-conventional
```

| File                    | Content                                                                             |
| ----------------------- | ----------------------------------------------------------------------------------- |
| `package.json`          | `"prettier": "@arnaud-zg/configs/prettier"`                                         |
| `eslint.config.mjs`     | spread `@arnaud-zg/configs/eslint`, plus `parserOptions.project` for your tsconfigs |
| `tsconfig.json`         | `"extends": "@arnaud-zg/configs/tsconfig/base.json"`, with your own `include`       |
| `.remarkrc.mjs`         | `export default` from `@arnaud-zg/configs/remark/docs`                              |
| `commitlint.config.mjs` | `export default` from `@arnaud-zg/configs/commitlint`                               |
| `lefthook.yml`          | `extends: [node_modules/@arnaud-zg/configs/lefthook/lefthook.yml]`                  |

Leave the config files themselves out of `tsconfig.json`'s `include`: the subpaths ship no type
declarations, so a strict typecheck reports them as untyped modules.
