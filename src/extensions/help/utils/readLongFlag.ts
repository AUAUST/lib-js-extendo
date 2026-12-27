import { last } from "@auaust/toolkit/array";
import { split } from "@auaust/toolkit/string";

import { splitHelpFlags } from "#extensions/help/utils/splitHelpFlags.ts";
import type { HelpOption } from "#extensions/help/types";

/**
 * The long flag of an option as help states it, which its conflicts name.
 *
 * @pure
 */
export function readLongFlag({ flags }: Pick<HelpOption, "flags">): string {
  return last(split(splitHelpFlags(flags).flag, ", ")) ?? flags;
}
