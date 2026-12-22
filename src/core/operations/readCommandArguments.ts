import { join } from "@auaust/toolkit/array";

import { CommandUsageError } from "#core/errors/CommandUsageError.ts";
import { parseUsageValue } from "#core/operations/parseUsageValue.ts";
import type {
  ArgumentDeclaration,
  CommandPath,
  LoadedChoices,
  ParsingCommandDeclaration,
} from "#core/types";

/** @confined */
function readArgument(
  argument: ArgumentDeclaration,
  choices: readonly string[] | undefined,
  values: readonly string[],
  errors: CommandUsageError[],
): unknown {
  const parsed = values.map((value) => {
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

  if (parsed.includes(undefined)) {
    return;
  }

  const items = parsed.flatMap((list) => {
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
 * Reads the value of each argument the command at `path` declares from its
 * positional arguments, each item in `choices` when the argument has them, a
 * variadic one taking every remaining value, adding a usage error to `errors`
 * for each one missing, invalid or in excess.
 *
 * @confined
 */
export function readCommandArguments(
  declaration: ParsingCommandDeclaration,
  path: CommandPath,
  {
    arguments: declared,
    choices,
  }: {
    readonly arguments: readonly ArgumentDeclaration[];
    readonly choices: LoadedChoices;
  },
  positionals: readonly string[],
  errors: CommandUsageError[],
): unknown[] {
  const values = declared.map((argument, index) => {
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
    declared.at(-1)?.variadic !== true &&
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
