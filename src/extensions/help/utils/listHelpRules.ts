import { isString } from "@auaust/toolkit";
import { join } from "@auaust/toolkit/array";

import type { HelpArgument, HelpOption } from "#extensions/help/types";

function describeChoices(
  choices: readonly string[] | undefined,
): string | undefined {
  return choices === undefined ? undefined : `choices: ${join(choices, ", ")}`;
}

function describeSeparator(separator: string | undefined): string | undefined {
  return separator === undefined
    ? undefined
    : `separated by ${JSON.stringify(separator)}`;
}

function listOptionRules(option: HelpOption): (string | false | undefined)[] {
  return [
    option.required && "required",
    option.multiple && "repeatable",
    describeSeparator(option.separator),
    option.default !== undefined && `default: ${option.default}`,
    describeChoices(option.choices),
    option.conflicts.length > 0 && `conflicts: ${join(option.conflicts, ", ")}`,
  ];
}

/**
 * The rules the values of `item`, an option or an argument, follow, as
 * help states them.
 *
 * @pure
 */
export function listHelpRules(item: HelpOption | HelpArgument): string[] {
  const rules = "flags" in item
    ? listOptionRules(item)
    : [describeSeparator(item.separator), describeChoices(item.choices)];

  return rules.filter(isString);
}
