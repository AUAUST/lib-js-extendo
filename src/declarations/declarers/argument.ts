import { defined, freeze } from "@auaust/toolkit/object";

import { deferRejections } from "#declarations/utils/deferRejections.ts";
import { freezeInput } from "#declarations/utils/freezeInput.ts";
import type {
  ArgumentDeclaration,
  DeclaredItem,
  PathLazy,
} from "#declarations/types";

interface ArgumentInput {
  readonly name: string;
  readonly description?: PathLazy<string>;
  readonly optional?: boolean;
  readonly variadic?: boolean;
  readonly separator?: string;
  readonly choices?: PathLazy<readonly string[]>;
  parse?(item: string): unknown;
}

type IsList<Input> = Input extends
  { readonly variadic: true } | { readonly separator: string }
  ? true
  : false;

type IsOptional<Input> = Input extends { readonly optional: true }
  ? true
  : false;

/**
 * Declares a positional argument, required unless `optional`, whose value lists
 * its items when `variadic` or given a `separator`: each value given, split by
 * the `separator` into trimmed items, empty ones dropped, each item in `choices`
 * when it has them and mapped by `parse`.
 *
 * @confined
 */
export function argument<const Input extends ArgumentInput>(
  input: Input &
    Readonly<Record<Exclude<keyof Input, keyof ArgumentInput>, never>>,
): ArgumentDeclaration<DeclaredItem<Input>, IsList<Input>, IsOptional<Input>>;
export function argument({
  name,
  description,
  optional = false,
  variadic = false,
  separator,
  choices,
  parse,
}: ArgumentInput): ArgumentDeclaration {
  return freeze({
    kind: "argument",
    name,
    optional,
    variadic,
    list: variadic || separator !== undefined,
    ...defined({
      description: deferRejections(description),
      separator,
      choices: freezeInput(choices),
      parse,
    }),
  });
}
