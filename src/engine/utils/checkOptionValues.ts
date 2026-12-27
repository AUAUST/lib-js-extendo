import { filter } from "@auaust/toolkit/array";

import { CommandUsageError, type OptionDeclaration } from "#declarations";
import { describeOptionFlags } from "#engine/utils/describeOptionFlags.ts";
import { findConflicts } from "#engine/utils/findConflicts.ts";

/**
 * Adds to `errors` a usage error for each of `options` required yet neither
 * given in `given` nor defaulted, and for each pair `given` holds, or shares
 * with `runValues`, that conflicts.
 *
 * @confined
 */
export function checkOptionValues(
  options: readonly OptionDeclaration[],
  given: ReadonlyMap<OptionDeclaration, unknown>,
  errors: CommandUsageError[],
  runValues: ReadonlyMap<OptionDeclaration, unknown> = new Map(),
): void {
  for (const option of options) {
    const value = given.has(option) ? given.get(option) : option.default;

    if (option.required && value === undefined) {
      errors.push(
        new CommandUsageError(
          `required option '${describeOptionFlags(option)}' not specified`,
        ),
      );
    }
  }

  const held = filter(options, (option) => given.has(option));

  for (const [index, option] of held.entries()) {
    errors.push(
      ...findConflicts([option], [...held.slice(index), ...runValues.keys()]),
    );
  }
}
