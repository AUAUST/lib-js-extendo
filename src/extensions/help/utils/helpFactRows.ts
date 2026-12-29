import { assemble, join } from "@auaust/toolkit/array";
import { split } from "@auaust/toolkit/string";

import { helpValueRow } from "#extensions/help/utils/helpValueRow.ts";
import type { TableRow } from "#entries";
import type { HelpFacts } from "#extensions/help/types";

/**
 * A row per line of `text`, since a cell prints on one line.
 *
 * @pure
 */
function textRows(name: string, text: string, depth: number): TableRow[] {
  return split(text, "\n").map((line, index) => {
    return { cells: [index === 0 ? name : "", line], depth };
  });
}

/**
 * The rows stating `facts`, their closing text last.
 *
 * @pure
 */
export function helpFactRows(facts: HelpFacts, depth: number): TableRow[] {
  return assemble(
    facts.consider !== undefined && textRows("consider", facts.consider, depth),
    facts.aliases.length > 0 && [
      { cells: ["aliases", join(facts.aliases, ", ")], depth },
    ],
    facts.arguments.map((argument) => {
      return helpValueRow(argument.usage, argument, depth);
    }),
    facts.options.map((option) => {
      return helpValueRow(option.flags, option, depth);
    }),
    facts.subcommands.length > 0 && [
      { cells: ["commands", join(facts.subcommands, ", ")], depth },
    ],
    facts.after !== undefined && textRows("", facts.after, depth),
  );
}
