import { join, last, map } from "@auaust/toolkit/array";
import { split } from "@auaust/toolkit/string";

import { splitHelpFlags } from "#extensions/help/utils/splitHelpFlags.ts";
import type { HelpContract } from "#extensions/help/types";

/**
 * The names of the run options of `contract`, and what to call for the rest.
 *
 * @pure
 */
export function describeRunOptionNames({
  program,
  runOptions,
}: Pick<HelpContract, "program" | "runOptions">): {
  readonly names: string;
  readonly note: string;
} {
  const names = map(runOptions, ({ flags }) => {
    return last(split(splitHelpFlags(flags).flag, ", ")) ?? flags;
  });

  return {
    names: join(names, " "),
    note: `apply to the whole run; full contract: ${program} --help`,
  };
}
