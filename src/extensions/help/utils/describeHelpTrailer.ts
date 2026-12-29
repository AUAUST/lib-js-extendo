import { join } from "@auaust/toolkit/array";

import { listHelpRules } from "#extensions/help/utils/listHelpRules.ts";
import type { HelpArgument, HelpOption } from "#extensions/help/types";

/**
 * The rules on the values of `item` on one line, `undefined` for none.
 *
 * @pure
 */
export function describeHelpTrailer(
  item: HelpOption | HelpArgument,
): string | undefined {
  const rules = listHelpRules(item);

  return rules.length === 0 ? undefined : join(rules, " · ");
}
