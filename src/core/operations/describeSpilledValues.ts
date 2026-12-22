import { assemble, join } from "@auaust/toolkit/array";

import { CommandUsageError } from "#core/errors/CommandUsageError.ts";
import { describeOptionFlags } from "#core/operations/describeOptionFlags.ts";
import type { CommandTokens } from "#core/types";

/**
 * The usage error of each positional that follows a list option's separate value,
 * naming the ways to give that option several values.
 *
 * @pure
 */
export function describeSpilledValues(
  spilled: CommandTokens["spilled"],
): CommandUsageError[] {
  return spilled.map(({ value, option }) => {
    const ways = assemble(
      option.multiple && [`repeat --${option.name} before each value`],
      option.separator !== undefined && [
        `join the values with '${option.separator}'`,
      ],
    );

    return new CommandUsageError(
      `'${value}' follows the value of option '${describeOptionFlags(option)}', which takes one value per flag: ${join(ways, " or ")}`,
    );
  });
}
