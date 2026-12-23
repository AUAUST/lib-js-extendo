import { CommandUsageError, type OptionDeclaration } from "#declarations";
import { describeOptionFlags } from "#engine/utils/describeOptionFlags.ts";

/**
 * The usage error of each of `options` given with one of `others`, where either
 * names the other as conflicting.
 *
 * @pure
 */
export function findConflicts(
  options: readonly OptionDeclaration[],
  others: readonly OptionDeclaration[],
): CommandUsageError[] {
  return options.flatMap((option) => {
    const conflicting = others.filter((other) => {
      return (
        option.conflicts.includes(other.name) ||
        other.conflicts.includes(option.name)
      );
    });

    return conflicting.map((other) => {
      return new CommandUsageError(
        `option '${describeOptionFlags(option)}' cannot be used with option '${describeOptionFlags(other)}'`,
      );
    });
  });
}
