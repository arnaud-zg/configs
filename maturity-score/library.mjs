import { changelog } from "@maturity-score/changesets";
import { githubIssues, publicDependents } from "@maturity-score/github";
import { npmDailyDownloads } from "@maturity-score/npm";
import { version } from "maturity-score";

import { subpathPeerRegistry } from "../internal/subpath-peer-registry.mjs";
import pkg from "../package.json" with { type: "json" };
import { levelsFrom } from "./levels-from.mjs";
import data from "./library.json" with { type: "json" };
import { saysWhereItRuns, worksFromReadme } from "./library.quests.mjs";

const libraryPeers = subpathPeerRegistry.requirementsFor(
  "./maturity-score/library",
  /** @type {Record<string, string>} */ (pkg.peerDependencies),
);
libraryPeers.assertSatisfied("@arnaud-zg/configs/maturity-score/library");

// TypeScript reads a quest one level lacks as undefined, which the file never holds.
const levels = /** @type {import("./levels-from.mjs").LevelData[]} */ (data);

/** The levels a library climbs, lowest first: each is a promise to someone about to install it. */
export const libraryLevels = levelsFrom(levels, {
  changelog,
  "github-issues": githubIssues,
  "npm-daily-downloads": npmDailyDownloads,
  "public-dependents": publicDependents,
  "says-where-it-runs": saysWhereItRuns,
  version,
  "works-from-readme": worksFromReadme,
});
