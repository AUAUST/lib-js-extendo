import { find } from "@auaust/toolkit/array";

import type {
  OptionDeclaration,
  ParsingCommandDeclaration,
} from "#declarations";
import type { CommandLayers } from "#engine/types";

/**
 * Checks that each name the options of the command `declaration` conflict with
 * is one of theirs or of `runOptions`, unless a layer failed to load.
 *
 * @throws {TypeError} When one is neither.
 */
export function checkConflictNames(
  declaration: ParsingCommandDeclaration,
  { options, failure }: CommandLayers,
  runOptions: readonly OptionDeclaration[],
): void {
  if (failure !== undefined) {
    return;
  }

  const names = new Set(
    [...options, ...runOptions].map(({ name }) => {
      return name;
    }),
  );

  for (const option of options) {
    const unmatched = find(option.conflicts, (name) => {
      return !names.has(name);
    });

    if (unmatched !== undefined) {
      throw new TypeError(
        `The ${declaration.name} command declares the --${option.name} option as conflicting with --${unmatched}, which neither it nor an extension of the run declares`,
      );
    }
  }
}
