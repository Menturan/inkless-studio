import type { AnyPuzzle, PuzzleDefinition } from './types';

/** Hides a definition's settings type; settings are re-parsed with its schema on every call. */
export function toAnyPuzzle<S>(definition: PuzzleDefinition<S>): AnyPuzzle {
  const parse = (raw: unknown): S => definition.settingsSchema.parse(raw);
  return {
    kind: definition.kind,
    group: definition.group,
    name: definition.name,
    blurb: definition.blurb,
    howTo: definition.howTo,
    rulesPrintedByDefault: definition.rulesPrintedByDefault,
    hasAnswers: definition.hasAnswers,
    printedName: definition.printedName,
    rules: definition.rules,
    parseSettings: parse,
    defaultSettings: () => definition.defaultSettings,
    printLocale: (settings, deviceLocale) => definition.printLocale(parse(settings), deviceLocale),
    build: (settings, random, context) => definition.build(parse(settings), random, context),
  };
}
