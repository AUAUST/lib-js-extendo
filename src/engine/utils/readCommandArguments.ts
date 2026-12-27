import { flatMap, includes, join, last, map } from "@auaust/toolkit/array";

import {
  CommandUsageError,
  type ArgumentDeclaration,
  type CommandPath,
  type ParsingCommandDeclaration,
} from "#declarations";
import { parseUsageValue } from "#engine/utils/parseUsageValue.ts";
import type { CommandLayers } from "#engine/types";

/** @confined */
function readArgument(
  argument: ArgumentDeclaration,
  choices: readonly string[] | undefined,
  values: readonly string[],
  errors: CommandUsageError[],
): unknown {
  const parsed = map(values, (value) => {
    return parseUsageValue(
      {
        invalid(item) {
          return `command-argument value '${item}' is invalid for argument '${argument.name}'.`;
        },
        separator: argument.separator,
        choices,
        parse: argument.parse,
      },
      value,
      errors,
    );
  });

  if (includes(parsed, undefined)) {
    return;
  }

  const items = flatMap(parsed, (list) => {
    return list ?? [];
  });

  if (items.length === 0 && !argument.optional) {
    errors.push(
      new CommandUsageError(`missing required argument '${argument.name}'`),
    );
  }

  return argument.list ? items : items[0];
}

/**
 * The value `positionals` give each argument of the command at `path`, adding a
 * usage error to `errors` for each one missing, invalid or in excess.
 *
 * @confined
 */
export function readCommandArguments(
  declaration: ParsingCommandDeclaration,
  path: CommandPath,
  {
    arguments: declared,
    choices,
  }: Pick<CommandLayers, "arguments" | "choices">,
  positionals: readonly string[],
  errors: CommandUsageError[],
): unknown[] {
  const values = map(declared, (argument, index) => {
    return readArgument(
      argument,
      choices.get(argument),
      argument.variadic
        ? positionals.slice(index)
        : positionals.slice(index, index + 1),
      errors,
    );
  });

  if (
    last(declared)?.variadic !== true &&
    positionals.length > declared.length
  ) {
    const subject = path.length > 0 ? ` for '${declaration.name}'` : "";
    const plural = declared.length === 1 ? "" : "s";

    errors.push(
      new CommandUsageError(
        `too many arguments${subject}. Expected ${declared.length} argument${plural} but got ${positionals.length}: ${join(positionals, ", ")}.`,
      ),
    );
  }

  return values;
}
