import { join } from "@auaust/toolkit/array";
import { trim } from "@auaust/toolkit/string";

import { listHelpRules } from "#extensions/help/utils/listHelpRules.ts";
import type { TableRow } from "#entries";
import type { HelpArgument, HelpOption } from "#extensions/help/types";

function describeRules(rules: readonly string[]): string {
  return rules.length === 0 ? "" : ` (${join(rules, "; ")})`;
}

/**
 * The row stating what `item` is and the rules on its values.
 *
 * @pure
 */
export function helpValueRow(
  name: string,
  item: HelpOption | HelpArgument,
  depth: number,
): TableRow {
  return {
    cells: [
      name,
      trim(`${item.description ?? ""}${describeRules(listHelpRules(item))}`),
    ],
    depth,
  };
}
