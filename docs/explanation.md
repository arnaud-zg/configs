[🏠 Home](../README.md) · [🚀 Tutorial](./tutorial.md) · [🛠️ How-to](./how-to.md) ·
[📖 Reference](./reference.md) · **💡 Explanation**

# 💡 Explanation

## Why one package, not five

A team wants the same house style installed consistently, not to pick configs à la carte across
separate repos. Five packages means five versions and five changelogs to keep in sync for no benefit
at this size. The `exports` map lets each subpath resolve independently from one package instead
(same model as [@vercel/style-guide](https://github.com/vercel/style-guide)).

## Why every peer dependency is optional

`peerDependenciesMeta.<name>.optional: true` on every peer means installing this package alone pulls
in nothing else. A consumer using only `/prettier` never gets nudged about `eslint` or `tsdown`.

## Why no build step and no barrel file (mostly)

Most subpaths ship their source files as-is. Nothing needs transpiling, and a barrel `index.ts`
would force every consumer to pull in every subpath's dependencies just to import one: importing it
just for `/prettier` would still try to load `/eslint`'s module and crash on a missing `@eslint/js`
peer that consumer never installed. Tree-shaking usually handles barrel files fine, but "usually"
isn't good enough here: when a bundler doesn't fully eliminate the unused re-exports, a consumer
ends up with every subpath's code (and its peer requirements) pulled in regardless. Not worth the
risk for a package whose whole point is "install only what you use." `./tsdown` is the one exception
(see below).

## Why `./tsdown` is the one export that's built

Every other subpath ships as-is (see above), but `./tsdown` resolves to built `dist/` output instead
of the checked-in `tsdown/base.ts` source. The difference: every other subpath is either inert data
(`.json`, `.yml`) or JS that a consumer's own bundler/runtime loads, so shipping raw source is fine.
`./tsdown` is different: it gets executed directly by tsdown's own config loader, `unrun`, when a
consumer's `tsdown.config.ts` does
`import { defineLibraryConfig } from "@arnaud-zg/configs/tsdown"`. `unrun` relies on Node's
`--experimental-strip-types`, which deliberately refuses to strip types for any file resolved under
`node_modules` (a safety/perf heuristic against transforming third-party code, not a bug). So raw
`tsdown/base.ts` published as the `./tsdown` export target fails to load for every real consumer,
even though it works fine when this repo builds it via a same-directory relative import, which is
exactly why the original test suite didn't catch it, and why the regression test for this imports
the packed tarball through its real `node_modules` resolution rather than a relative path.

## Why `tsdown.config.ts` in this repo passes `exports: false`

`tsdown`'s shared config auto-generates `package.json`'s `exports` map from `entry` by default,
convenient for a library with one entry point. This package hand-maintains its own `exports` map, so
its self-build overrides that default off. This isn't hypothetical: it happened once and collapsed
the real map down to one entry before being caught.

## The `${configDir}` limitation

TypeScript's `${configDir}` template is meant to let a base tsconfig's paths resolve relative to
whatever extends it, but with this package's target TypeScript version, it only expands inside
`compilerOptions` fields, not top-level `include`/`exclude`. Several variants use it there anyway,
so a project extending them and relying on the inherited `include` will hit "No inputs were found."
Always declare your own `include`/`exclude`.

## Why releases go through shiplane

The release used to be three hand-written scripts: open the release PR, then publish, tag and create
the GitHub release. They worked, but they were a copy of what
[shiplane](https://www.npmjs.com/package/shiplane) already does for the other `arnaud-zg`
repositories, and they published from a laptop with an npm login. shiplane keeps the same steps and
the same `v<version>` tags, publishes from `ship.yml` through npm trusted publishing with
provenance, and a fix to the release flow reaches this repository with a version bump instead of a
script edit.

## Why the Claude Code plugins moved out

This repository used to host a Claude Code plugin marketplace next to the npm package. They shared a
git history and nothing else: the package is consumed with `pnpm add` and released to npm, the
plugins with `git clone` and released by tag. Keeping both meant two release flows in one script,
plugin tests in the package's test run, and a `files` list that had to exclude half the repository.

They now live in [arnaud-zg/skills](https://github.com/arnaud-zg/skills), which consumes this
package like any other project. That is the better test of it anyway: every config here is used from
`node_modules` by a real repository, not from a relative path.

## Why the maturity levels are data, not code

One set of rules must score every library the same way, whichever repository asks. A copy of the
levels in each repository drifts, so they live here once.

They are written in JSON, with no function in it, in the shape a `shiplane.yml` gives its adapters:
a name, or `use` with `with`. maturity-score only reads a JavaScript or TypeScript config today. If
it learns YAML as shiplane did, this file is already valid YAML and can be read as it is. Until
then, a short function, `levelsFrom`, turns the names into quests. The cost is that JSON holds no
comments, so the reason for each threshold is in the
[Reference](./reference.md#maturity-game-for-libraries).

Another kind of project, such as articles, gets its own game: one JSON file and one export beside
`library`.

## Why commitlint instead of a hand-rolled script

The `commit-msg` hook used to run a hand-rolled shell script (`grep -qE` against a fixed pattern).
Every wrinkle (merge/revert commits, the optional `[JIRA-1]` tag, breaking-change `!`) was a
manually maintained regex edge case. `commitlint` and `@commitlint/config-conventional` already
encode that grammar as a maintained package; `@arnaud-zg/configs/commitlint` just extends it and
adds one rule, a mandatory scope. Bonus: unlike the old script, `pnpm exec commitlint --edit {1}`
doesn't hardcode a `node_modules/@arnaud-zg/configs/...` path, so the `lefthook-local.yml` override
this repo needed just to work around that path is gone too.

## Why `main` is protected via Lefthook

This is an opinionated choice, not a default: direct commits to `main` are not acceptable, every
change goes through a branch and a PR. `git commit --no-verify` can still bypass the hook, that's
intentional too, it's a local, client-side check, not a security boundary. The point isn't to make
bypassing impossible, it's to make bypassing something you have to choose to do, not something that
happens by accident. Real enforcement (blocking a bypassed push, not just a local commit) needs
GitHub branch protection on `main` configured server-side; the Lefthook hook alone can't provide
that.

## The peer-check engine

`internal/` checks that a subpath's declared peers are actually installed, at the right version, the
moment that subpath is imported. It's modeled as pure values plus one boundary, not one big
function, so most of it is unit-testable with no fixture at all.

```mermaid
flowchart BT
    subgraph values["Value Objects (pure, no I/O)"]
        CR["caret-range.mjs"]
        PKR["PackageRange"]
        IP["InstalledPackage"]
        PQ["PeerRequirement"]
        PKR --> CR
        PQ --> PKR
    end

    subgraph boundary["The only real-world reads"]
        RIP["resolveInstalledPackage"]
        TOGGLE["peer-check-toggle.mjs"]
        RIP --> IP
    end

    subgraph orchestration["Orchestration"]
        PRL["PeerRequirementList"]
        ERR["MissingPeerDependenciesError"]
        REG["SubpathPeerRegistry"]
        CONFIG["subpath-peers.config.mjs"]
        PRL --> PQ
        PRL --> RIP
        PRL --> TOGGLE
        PRL --> ERR
        REG --> PQ
        REG --> PRL
        CONFIG --> REG
    end

    ENTRY["a subpath entry file"] --> REG
```

- **`PackageRange`, `InstalledPackage`, `PeerRequirement`** are Value Objects: immutable, defined
  entirely by their data, safe to construct by hand in a test. `PeerRequirement#checkAgainst` takes
  an `InstalledPackage` as an argument; it never resolves one itself.
- **`resolve-installed-package.mjs`** is the one place this domain touches disk. Everything above it
  in the diagram is provably pure.
- **`peer-check-toggle.mjs`** is the other real-world read: the `ARNAUD_ZG_CONFIGS_SKIP_PEER_CHECK`
  escape hatch, checked once per subpath, in one place.
- **`PeerRequirementList`** is where the two meet: it asks the resolver for real facts, asks each
  requirement to check itself, and throws `MissingPeerDependenciesError` if anything failed.
- **`SubpathPeerRegistry`** is what every subpath entry file actually calls: it builds the
  `PeerRequirement`s a `PeerRequirementList` needs from `subpath-peers.config.mjs`'s
  subpath-to-peer-names table, kept as a separate, plain-data file so editing it (adding a subpath,
  changing its peers) needs no code changes. `package.unit.test.ts` checks it against
  `peerDependencies` in both directions: nothing declared there is missing here, and nothing here is
  orphaned there.

No Entity lives here, on purpose: nothing in this domain has identity that survives a state change.
Every piece is either a stateless fact, resolved fresh each time, or a stateless comparison against
it.

## Why `resolve-installed-package.mjs` has a performance regression test

It runs on every consumer's tool startup (`eslint`, `prettier`, `tsdown`, `remark`, `commitlint`),
not just in CI, so it must stay cheap. Measured cost for this repo's own 23 peers: about 8ms. The
correctness tests only assert _that_ a version resolves, not how fast, so a future change swapping
the `require()`/`readFileSync` fallback for something categorically slower (a spawned process, a
network call) wouldn't be caught without a dedicated test. 50ms (~6x measured cost) is tight enough
to catch that, loose enough not to flake on a slow CI runner.

### Why there's a second guard for a huge, deeply-nested monorepo

Cost scales with directory depth to `node_modules`, not repo size: nothing here reads anything but
`package.json` files on that one path. A huge monorepo differs from this one only if a package sits
many workspace layers deep (Bazel/Nx-style, or unhoisted npm nesting). Measured up to 150 levels at
~0.025ms/level, ~4ms total, deeper than any real install nests. The test fixes `DEPTH` at 100 and
asserts 50ms, ~10x that measured cost.
