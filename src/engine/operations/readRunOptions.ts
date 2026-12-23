import { noop } from "@auaust/toolkit";

import { command, type OptionDeclaration } from "#declarations";
import { parseCommandTokens } from "#engine/operations/parseCommandTokens.ts";
import type { ComposedProgram } from "#engine/types";

/**
 * Reads the options of extensions `args` hold wherever they stand, for a run
 * whose commands cannot tell their own; skips invalid ones.
 *
 * @throws {TypeError} When two options of extensions share a name or a short flag.
 */
export function readRunOptions(
  { root, options, triggers, separators }: ComposedProgram,
  args: readonly string[],
): ReadonlyMap<OptionDeclaration, unknown> {
  const runValues = new Map<OptionDeclaration, unknown>();

  parseCommandTokens(
    command({ name: root.name, action: noop }),
    {
      options: [],
      arguments: [],
      choices: new Map(),
      runOptions: [...options.keys()],
      composed: {
        options,
        triggers,
        separators,
      },
      runValues,
      misspelled: new Map(),
      path: [root.name],
    },
    args,
    [],
  );

  return runValues;
}
