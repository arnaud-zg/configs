import { expect, test } from "vitest";

import levels from "./library.json" with { type: "json" };

test("every quest of the library levels is a name, or a name with options", () => {
  const quests = levels.flatMap((level) => Object.values(level.quests ?? {}));

  expect(quests).toHaveLength(8);
  for (const quest of quests) {
    const { use } = typeof quest === "string" ? { use: quest } : quest;
    expect(use).toMatch(/^[a-z][A-Za-z]+$/);
    if (typeof quest !== "string") expect(Object.keys(quest)).toEqual(["use", "with"]);
  }
});
