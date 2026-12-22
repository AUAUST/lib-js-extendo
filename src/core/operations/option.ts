import { isArray } from "@auaust/toolkit";
import { assemble } from "@auaust/toolkit/array";
import { defined, freeze } from "@auaust/toolkit/object";

import { deferRejections } from "#core/utils/deferRejections.ts";
import { toOptionKey } from "#core/utils/toOptionKey.ts";
import type { CommandPath, Lazy, OptionDeclaration } from "#core/types";

interface BooleanOptionInput {
  readonly name: string;
  readonly type: "boolean";
  readonly description?: Lazy<string, [path: CommandPath]>;
  readonly short?: string;
  readonly default?: boolean;
  readonly conflicts?: readonly string[];
}

interface StringOptionInput {
  readonly name: string;
  readonly type: "string";
  readonly description?: Lazy<string, [path: CommandPath]>;
  readonly short?: string;
  readonly placeholder?: string;
  readonly default?: unknown;
  readonly required?: boolean;
  /**
   * Whether each repeat of the option adds its items to its value.
   */
  readonly multiple?: boolean;
  /**
   * Splits each value given into trimmed items, dropping empty ones.
   */
  readonly separator?: string;
  /**
   * The only items the option accepts.
   */
  readonly choices?: Lazy<readonly string[], [path: CommandPath]>;
  readonly conflicts?: readonly string[];
  /**
   * Maps each item given, after the `choices` check.
   */
  parse?(item: string): unknown;
}

type OptionInput = BooleanOptionInput | StringOptionInput;

type OptionField = keyof BooleanOptionInput | keyof StringOptionInput;

type StringItem<Input> = Input extends {
  parse(...parameters: never): infer Parsed;
}
  ? Parsed
  : Input extends { readonly choices: readonly (infer Choice)[] }
    ? Choice
    : string;

type StringValue<Input> = Input extends
  { readonly multiple: true } | { readonly separator: string }
  ? StringItem<Input>[]
  : StringItem<Input>;

type Presence<Input> = Input extends
  { readonly default: NonNullable<unknown> } | { readonly required: true }
  ? never
  : undefined;

type OptionValue<Input> =
  | (Input extends { readonly type: "boolean" }
      ? Input extends { readonly default: boolean }
        ? boolean
        : true
      : StringValue<Input>)
  | Presence<Input>;

/**
 * Declares an option: a boolean flag, `true` when given, or a string option,
 * listing items when `multiple` or given a `separator`; `undefined` when not
 * given, unless it has a `default` or is `required`. Its value is keyed by its
 * name in camelCase, as `OptionKey` states.
 *
 * @confined
 */
export function option<const Input extends OptionInput>(
  input: Input & Readonly<Record<Exclude<keyof Input, OptionField>, never>>,
): OptionDeclaration<Input["name"], OptionValue<Input>>;
export function option(input: OptionInput): OptionDeclaration {
  const required = input.type === "string" && input.required === true;

  const multiple = input.type === "string" && input.multiple === true;

  const separator = input.type === "string" ? input.separator : undefined;

  return freeze({
    name: input.name,
    key: toOptionKey(input.name),
    type: input.type,
    ...defined({
      description: deferRejections(input.description),
      short: input.short,
    }),
    ...(input.type === "string" &&
      input.placeholder !== undefined && {
        placeholder: input.placeholder,
      }),
    ...defined({ default: input.default }),
    required,
    multiple,
    ...defined({ separator }),
    list: multiple || separator !== undefined,
    ...(input.type === "string" &&
      input.choices !== undefined && {
        choices: isArray(input.choices)
          ? freeze([...input.choices])
          : deferRejections(input.choices),
      }),
    conflicts: freeze(assemble(input.conflicts)),
    ...(input.type === "string" &&
      input.parse !== undefined && { parse: input.parse }),
  });
}
