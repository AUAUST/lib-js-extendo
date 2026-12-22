import { assemble } from "@auaust/toolkit/array";

import { readCommandArguments } from "#core/operations/readCommandArguments.ts";
import { isCommandUsageError } from "#core/utils/isCommandUsageError.ts";
import { recordValues } from "#core/utils/recordValues.ts";
import type { CommandUsageError } from "#core/errors/CommandUsageError.ts";
import type {
  ArgumentDeclaration,
  CommandPath,
  LoadedChoices,
  OptionDeclaration,
  ParsingCommandDeclaration,
} from "#core/types";

type GivenValues = ReadonlyMap<OptionDeclaration, unknown>;

/** @confined */
function createParameters(
  declaration: ParsingCommandDeclaration,
  path: CommandPath,
  options: readonly OptionDeclaration[],
  given: GivenValues,
  argumentValues: readonly unknown[],
  errors: CommandUsageError[],
): readonly unknown[] {
  const values = assemble(
    argumentValues,
    declaration.options.length > 0 && [recordValues(options, given)],
  );

  if (declaration.parse === undefined) {
    return values;
  }

  try {
    return declaration.parse(...values, {
      path,
      options: recordValues(options, given),
    });
  } catch (error) {
    if (isCommandUsageError(error)) {
      errors.push(error);

      return values;
    }

    throw error;
  }
}

/**
 * Reads the parameters the action of the command at `path` receives from its
 * positional arguments and the options `given`, adding its usage errors to
 * `errors`; `undefined` when an argument is invalid or `errors` already held one.
 *
 * @throws {unknown} What the command's `parse` throws besides a usage error.
 * @confined
 */
export function readCommandParameters(
  declaration: ParsingCommandDeclaration,
  {
    path,
    layers,
    given,
    positionals,
  }: {
    readonly path: CommandPath;
    readonly layers: {
      readonly options: readonly OptionDeclaration[];
      readonly arguments: readonly ArgumentDeclaration[];
      readonly choices: LoadedChoices;
    };
    readonly given: GivenValues;
    readonly positionals: readonly string[];
  },
  errors: CommandUsageError[],
): readonly unknown[] | undefined {
  const argumentValues = readCommandArguments(
    declaration,
    path,
    layers,
    positionals,
    errors,
  );

  return errors.length > 0
    ? undefined
    : createParameters(
        declaration,
        path,
        layers.options,
        given,
        argumentValues,
        errors,
      );
}
