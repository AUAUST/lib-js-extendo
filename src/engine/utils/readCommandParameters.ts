import { isArray } from "@auaust/toolkit";
import { assemble } from "@auaust/toolkit/array";
import { omit } from "@auaust/toolkit/object";

import {
  deferRejections,
  type CommandPath,
  type CommandUsageError,
  type OptionDeclaration,
  type ParsingCommandDeclaration,
} from "#declarations";
import { isCommandUsageError } from "#engine/utils/isCommandUsageError.ts";
import { readCommandArguments } from "#engine/utils/readCommandArguments.ts";
import { recordValues } from "#engine/utils/recordValues.ts";
import type { CommandLayers } from "#engine/types";

type GivenValues = ReadonlyMap<OptionDeclaration, unknown>;

/**
 * @throws {TypeError} When `parsed`, which the `parse` of the command `name`
 * returned, is no list.
 */
function checkParameters(parsed: unknown, name: string): readonly unknown[] {
  if (!isArray(parsed)) {
    deferRejections(parsed);

    throw new TypeError(
      `The parse of the ${name} command returns no list of parameters`,
    );
  }

  return parsed;
}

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
    return checkParameters(
      declaration.parse(...values, { path }),
      declaration.name,
    );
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
 * once `errors`, which gains its usage errors, holds one before its `parse`,
 * left out when `partial`.
 *
 * @throws {TypeError} When the command's `parse` returns no list.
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
    partial,
  }: {
    readonly path: CommandPath;
    readonly layers: CommandLayers;
    readonly given: GivenValues;
    readonly positionals: readonly string[];
    readonly partial: boolean;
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
        partial ? omit(declaration, "parse") : declaration,
        path,
        layers.options,
        given,
        argumentValues,
        errors,
      );
}
