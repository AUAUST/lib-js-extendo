import { assemble } from "@auaust/toolkit/array";
import { defined, freeze } from "@auaust/toolkit/object";

import { checkOption } from "#declarations/utils/checkOption.ts";
import { deferRejections } from "#declarations/utils/deferRejections.ts";
import { freezeInput } from "#declarations/utils/freezeInput.ts";
import { toOptionKey } from "#declarations/utils/toOptionKey.ts";
import type {
  DeclaredItem,
  OptionDeclaration,
  PathLazy,
} from "#declarations/types";

interface BooleanOptionInput {
  readonly name: string;
  readonly type: "boolean";
  readonly description?: PathLazy<string>;
  readonly short?: string;
  readonly default?: boolean;
  /**
   * Whether help states the option repeatable; its value stays `true`.
   */
  readonly multiple?: boolean;
  /**
   * The names of the options it cannot be used with; stating a conflict on one
   * of the two suffices.
   */
  readonly conflicts?: readonly string[];
}

interface StringOptionInput {
  readonly name: string;
  readonly type: "string";
  readonly description?: PathLazy<string>;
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
  readonly choices?: PathLazy<readonly string[]>;
  /**
   * The names of the options it cannot be used with; stating a conflict on one
   * of the two suffices.
   */
  readonly conflicts?: readonly string[];
  /**
   * Maps each item given, after the `choices` check.
   */
  parse?(item: string): unknown;
}

type OptionInput = BooleanOptionInput | StringOptionInput;

type OptionField<Input> = Input extends { readonly type: "boolean" }
  ? keyof BooleanOptionInput
  : keyof StringOptionInput;

type StringValue<Input> = Input extends
  { readonly multiple: true } | { readonly separator: string }
  ? DeclaredItem<Input>[]
  : DeclaredItem<Input>;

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
 * @throws {TypeError} When no argument could give it: an unusable name or short
 * flag, an unknown type or a conflict with itself.
 * @confined
 */
export function option<const Input extends OptionInput>(
  input: Input &
    Readonly<Record<Exclude<keyof Input, OptionField<Input>>, never>>,
): OptionDeclaration<Input["name"], OptionValue<Input>>;
export function option(input: OptionInput): OptionDeclaration {
  const { name, type, description, short, multiple = false, conflicts } = input;

  const {
    placeholder,
    required = false,
    separator,
    choices,
    parse,
  }: Partial<StringOptionInput> = type === "string" ? input : {};

  checkOption(input);

  return freeze({
    kind: "option",
    name,
    key: toOptionKey(name),
    type,
    required,
    multiple,
    list: type === "string" && (multiple || separator !== undefined),
    conflicts: freeze(assemble(conflicts)),
    ...defined({
      description: deferRejections(description),
      short,
      placeholder,
      default: input.default,
      separator,
      choices: freezeInput(choices),
      parse,
    }),
  });
}
