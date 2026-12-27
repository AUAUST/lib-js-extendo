import { join, map } from "@auaust/toolkit/array";

import { readLongFlag } from "#extensions/help/utils/readLongFlag.ts";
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
  return {
    names: join(map(runOptions, readLongFlag), " "),
    note: `apply to the whole run; full contract: ${program} --help`,
  };
}
