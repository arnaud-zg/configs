import { defineQuest, z } from "maturity-score/plugin";
import { fakeContext, sampleSubject } from "maturity-score/testing";
import { describe, expect, test } from "vitest";

import { levelsFrom } from "./levels-from.mjs";

const waited = defineQuest({
  options: z.object({ days: z.number().default(1) }),
  check: (_subject, { days }) => Promise.resolve({ met: true, evidence: `${String(days)} days` }),
});

const evidenceOf = async (slot: string | { use: string; with?: unknown }) => {
  const levels = levelsFrom(
    [
      { name: "Egg", icon: "🥚" },
      { name: "Bird", icon: "🐣", quests: { Waited: slot } },
    ],
    { waited },
  );
  return (await levels[1].quests.Waited.check(sampleSubject(), fakeContext())).evidence;
};

describe("levels written as data", () => {
  test("a quest named alone takes its defaults", async () => {
    expect(await evidenceOf("waited")).toBe("1 days");
  });

  test("a quest named by use takes the options of with", async () => {
    expect(await evidenceOf({ use: "waited", with: { days: 7 } })).toBe("7 days");
  });

  test("an unknown quest fails at load and lists the ones that exist", async () => {
    await expect(evidenceOf("wated")).rejects.toThrow('no quest named "wated": name one of waited');
  });

  test("a wrong option fails at load, before any quest runs", async () => {
    await expect(evidenceOf({ use: "waited", with: { days: "7" } })).rejects.toThrow(
      "Invalid quest options",
    );
  });
});
