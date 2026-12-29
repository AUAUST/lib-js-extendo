import { join } from "@auaust/toolkit/array";

import { CommandUsageError, type OptionDeclaration } from "#declarations";
import { describeOptionFlags } from "#engine/utils/describeOptionFlags.ts";

/**
 * The usage errors of the options `given` to the command at `path`, which does
 * not run since `subcommand` follows it.
 *
 * @pure
 */
export function describeSkipped(
  given: ReadonlyMap<OptionDeclaration, unknown>,
  path: readonly string[],
  subcommand: string,
): CommandUsageError[] {
  return [...given.keys()].map((option) => {
    return new CommandUsageError(
      `option '${describeOptionFlags(option)}' applies to '${join(path, " ")}', which does not run when '${subcommand}' is given: give it after '${subcommand}'`,
    );
  });
}
