import { CommandUsageError, type OptionDeclaration } from "#declarations";
import { conflictingOptions } from "#engine/utils/conflictingOptions.ts";
import { describeOptionFlags } from "#engine/utils/describeOptionFlags.ts";

/**
 * Adds to `errors` a usage error for each of `options` required yet neither given
 * in `given` nor defaulted, and for each pair `given` holds that conflicts.
 *
 * @confined
 */
export function checkOptionValues(
  options: readonly OptionDeclaration[],
  given: ReadonlyMap<OptionDeclaration, unknown>,
  errors: CommandUsageError[],
): void {
  const reported: (readonly [OptionDeclaration, OptionDeclaration])[] = [];

  for (const option of options) {
    const value = given.has(option) ? given.get(option) : option.default;

    if (option.required && value === undefined) {
      errors.push(
        new CommandUsageError(
          `required option '${describeOptionFlags(option)}' not specified`,
        ),
      );
    }

    for (const other of options) {
      if (
        !(
          given.has(option) &&
          given.has(other) &&
          option.conflicts.includes(other.name)
        ) ||
        reported.some(([first, second]) => {
          return first === other && second === option;
        })
      ) {
        continue;
      }

      reported.push([option, other]);

      errors.push(
        conflictingOptions(
          describeOptionFlags(option),
          describeOptionFlags(other),
        ),
      );
    }
  }
}
