import { filter, includes, join, map } from "@auaust/toolkit/array";
import { split, trim } from "@auaust/toolkit/string";

import { CommandUsageError } from "#declarations";
import { isCommandUsageError } from "#engine/utils/isCommandUsageError.ts";

function splitValue(value: string, separator: string | undefined): string[] {
  if (separator === undefined) {
    return [value];
  }

  const items = map(split(value, separator), (item) => trim(item));

  return filter(items, (item) => item !== "");
}

/**
 * The items of `value`, given to an option or argument, or `undefined` once one
 * is invalid, adding a usage error to `errors` for each.
 *
 * @confined
 */
export function parseUsageValue(
  {
    invalid,
    separator,
    choices,
    parse,
  }: {
    /**
     * Leads the usage error of an invalid item.
     */
    invalid(item: string): string;
    /**
     * Splits `value` into trimmed items, dropping empty ones.
     */
    separator: string | undefined;
    /**
     * The only items accepted.
     */
    choices: readonly string[] | undefined;
    /**
     * Maps each accepted item.
     */
    parse: ((item: string) => unknown) | undefined;
  },
  value: string,
  errors: CommandUsageError[],
): unknown[] | undefined {
  const items: unknown[] = [];

  let failed = false;

  for (const item of splitValue(value, separator)) {
    if (choices !== undefined && !includes(choices, item)) {
      errors.push(
        new CommandUsageError(
          `${invalid(item)} Allowed choices are ${join(choices, ", ")}.`,
        ),
      );

      failed = true;

      continue;
    }

    try {
      items.push(parse === undefined ? item : parse(item));
    } catch (error) {
      if (!isCommandUsageError(error)) {
        throw error;
      }

      errors.push(new CommandUsageError(`${invalid(item)} ${error.message}`));

      failed = true;
    }
  }

  return failed ? undefined : items;
}
