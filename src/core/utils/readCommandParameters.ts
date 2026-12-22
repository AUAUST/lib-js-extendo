import { assemble } from "@auaust/toolkit/array";

import { isCommandUsageError } from "#core/utils/isCommandUsageError.ts";
import { readCommandArguments } from "#core/utils/readCommandArguments.ts";
import { recordValues } from "#core/utils/recordValues.ts";
import type { CommandUsageError } from "#core/errors/CommandUsageError.ts";
import type {
  CommandLayers,
  CommandPath,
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
    return declaration.parse(...values, { path });
  } catch (error) {
    if (isCommandUsageError(error)) {
      errors.push(error);

      return values;
    }

    throw error;
  }
}

/**
 * The parameters the action of the command at `path` receives, or `undefined`
 * once `errors`, which gains its usage errors, holds one before its `parse`.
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
    readonly layers: CommandLayers;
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
