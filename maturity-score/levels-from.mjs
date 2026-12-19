/** @typedef {import("maturity-score/plugin").Quest} Quest */
/** @typedef {import("maturity-score").StartLevel} StartLevel */
/** @typedef {import("maturity-score").Level} Level */
/** A quest as data: its name, or `use` its name `with` its options, as a slot of shiplane.yml.
 * @typedef {string | { use: string, with?: unknown }} QuestSlot */
/** @typedef {StartLevel & { quests?: Record<string, QuestSlot> }} LevelData */

/**
 * Turns levels written as data into the levels `defineGame` takes, so a game can live in a file
 * with no code. Each quest option is checked by the quest itself.
 * @param {readonly LevelData[]} levels
 * @param {Record<string, (options?: any) => Quest>} catalog every quest the data can name
 * @returns {[StartLevel, ...Level[]]}
 */
export function levelsFrom(levels, catalog) {
  /** @param {QuestSlot} slot */
  const questFrom = (slot) => {
    const { use, with: options } = typeof slot === "string" ? { use: slot, with: undefined } : slot;
    const quest = Object.hasOwn(catalog, use) ? catalog[use] : undefined;
    if (!quest) {
      throw new Error(`no quest named "${use}": name one of ${Object.keys(catalog).join(", ")}`);
    }
    return quest(options);
  };
  const built = levels.map(({ quests, ...level }) =>
    quests
      ? {
          ...level,
          quests: Object.fromEntries(
            Object.entries(quests).map(([name, slot]) => [name, questFrom(slot)]),
          ),
        }
      : level,
  );
  return /** @type {[StartLevel, ...Level[]]} */ (built);
}
