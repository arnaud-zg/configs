import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { defineQuest, z } from "maturity-score/plugin";

const TEST = /\.test\.tsx?$/;

/**
 * Every file and folder under `dir`, relative to it; none when it does not exist.
 * @param {string} dir
 * @returns {Promise<string[]>}
 */
const filesIn = (dir) => readdir(dir, { recursive: true }).catch(() => []);

/**
 * The lead package has an `examples/` folder, and a test in its `src/` names it, so the example a
 * reader pastes is the one the tests run.
 */
export const worksFromReadme = defineQuest({
  options: z.object({}),
  check: async (subject, _options, { cwd }) => {
    const lead = subject.dirs?.[0];
    if (lead === undefined) return { met: false, evidence: "no folder to look in" };
    const root = path.join(cwd, lead);
    if ((await filesIn(path.join(root, "examples"))).length === 0) {
      return { met: false, evidence: `add an examples/ folder to ${lead}` };
    }
    const tests = (await filesIn(path.join(root, "src"))).filter((file) => TEST.test(file)).sort();
    for (const file of tests) {
      if ((await readFile(path.join(root, "src", file), "utf8")).includes("examples")) {
        return { met: true, evidence: `examples/ run by src/${file}` };
      }
    }
    return { met: false, evidence: `add a test in ${lead}/src that runs examples/` };
  },
});

/**
 * The lead package's `package.json` declares the Node version it needs, or the packages it runs
 * inside (`peerDependencies`), so a reader knows before installing.
 */
export const saysWhereItRuns = defineQuest({
  options: z.object({}),
  check: async (subject, _options, { cwd }) => {
    const lead = subject.dirs?.[0];
    if (lead === undefined) return { met: false, evidence: "no folder to look in" };
    /** @type {{ engines?: { node?: string }, peerDependencies?: Record<string, string> }} */
    const manifest = JSON.parse(await readFile(path.join(cwd, lead, "package.json"), "utf8"));
    const declared = [
      ...(manifest.engines?.node ? [`node ${manifest.engines.node}`] : []),
      ...Object.keys(manifest.peerDependencies ?? {}),
    ];
    return declared.length > 0
      ? { met: true, evidence: `runs on ${declared.join(", ")}` }
      : { met: false, evidence: "add engines.node or peerDependencies to its package.json" };
  },
});
