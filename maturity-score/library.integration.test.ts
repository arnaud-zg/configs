import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { defineGame } from "maturity-score";
import { fakeContext, sampleSubject } from "maturity-score/testing";
import { afterEach, beforeEach, describe, expect, test } from "vitest";

import { libraryLevels } from "./library.mjs";

let cwd = "";
beforeEach(() => {
  cwd = mkdtempSync(path.join(os.tmpdir(), "maturity-score-library-"));
});
afterEach(() => {
  rmSync(cwd, { recursive: true, force: true });
});

const write = (file: string, text: string) => {
  const full = path.join(cwd, "packages/sample", file);
  mkdirSync(path.dirname(full), { recursive: true });
  writeFileSync(full, text);
};

const answer = (name: string) => {
  const quest = libraryLevels
    .flatMap((level) => ("quests" in level ? Object.entries(level.quests) : []))
    .find(([found]) => found === name)?.[1];
  if (!quest) throw new Error(`no quest "${name}"`);
  return quest.check(sampleSubject(), fakeContext({ cwd }));
};

test("maturity-score accepts the levels, lowest first", () => {
  const game = defineGame({ subjects: () => Promise.resolve([]), levels: libraryLevels });

  expect(game.levels.map(({ name }) => name)).toEqual([
    "Experimental",
    "Ready to adopt",
    "Battle-tested",
  ]);
});

describe("a library works from the README", () => {
  test("given no examples, then it says to add them", async () => {
    expect(await answer("Works from the README")).toEqual({
      met: false,
      evidence: "add an examples/ folder to packages/sample",
    });
  });

  test("given examples no test runs, then it says to add the test", async () => {
    write("examples/basic.ts", "");
    write("src/index.test.ts", "");

    expect(await answer("Works from the README")).toEqual({
      met: false,
      evidence: "add a test in packages/sample/src that runs examples/",
    });
  });

  test("given a test that names the examples, then it is met", async () => {
    write("examples/basic.ts", "");
    write("src/examples.test.ts", 'import "../examples/basic";');

    expect(await answer("Works from the README")).toEqual({
      met: true,
      evidence: "examples/ run by src/examples.test.ts",
    });
  });
});

describe("a library says where it runs", () => {
  test("given neither engines nor peers, then it says what to add", async () => {
    write("package.json", "{}");

    expect(await answer("Says where it runs")).toEqual({
      met: false,
      evidence: "add engines.node or peerDependencies to its package.json",
    });
  });

  test("given both, then it names them", async () => {
    write(
      "package.json",
      JSON.stringify({ engines: { node: ">=22" }, peerDependencies: { vitest: "*" } }),
    );

    expect(await answer("Says where it runs")).toEqual({
      met: true,
      evidence: "runs on node >=22, vitest",
    });
  });
});
