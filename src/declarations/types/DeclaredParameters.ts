import type { ArgumentDeclaration } from "#declarations/types/ArgumentDeclaration.ts";
import type { OptionDeclaration } from "#declarations/types/OptionDeclaration.ts";
import type { OptionKey } from "#declarations/types/OptionKey.ts";

type ArgumentValue<Item, List, Optional> = List extends true
  ? Item[]
  : Optional extends true
    ? Item | undefined
    : Item;

type ArgumentValues<Arguments> = Arguments extends readonly [
  infer First,
  ...infer Others,
]
  ? First extends ArgumentDeclaration<infer Item, infer List, infer Optional>
    ? [ArgumentValue<Item, List, Optional>, ...ArgumentValues<Others>]
    : unknown[]
  : Arguments extends readonly []
    ? []
    : unknown[];

type InlineOptionValues<Options extends readonly unknown[]> = {
  readonly [
    Option in Extract<Options[number], OptionDeclaration> as OptionKey<
      Option["name"]
    >
  ]: Option extends OptionDeclaration<string, infer Value> ? Value : never;
};

type OptionValues<Options> = Options extends readonly unknown[]
  ? [Exclude<Options[number], OptionDeclaration>] extends [never]
    ? InlineOptionValues<Options>
    : InlineOptionValues<Options> & Readonly<Record<string, unknown>>
  : Readonly<Record<string, unknown>>;

/**
 * The parameters a command's action receives from its declarations: each
 * argument's value, then its options' values keyed by `OptionKey` of their names
 * when it declares any. Loaded ones are `unknown`.
 */
export type DeclaredParameters<Arguments, Options> = [
  ...ArgumentValues<Arguments>,
  ...(Options extends readonly [] ? [] : [OptionValues<Options>]),
];
