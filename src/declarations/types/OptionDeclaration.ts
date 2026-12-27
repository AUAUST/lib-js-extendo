import type { OptionKey } from "#declarations/types/OptionKey.ts";
import type { PathLazy } from "#declarations/types/PathLazy.ts";

/**
 * An option of a command, given as `--<name>` or its `short` flag, its parsed
 * value typed `Value`.
 */
export interface OptionDeclaration<
  Name extends string = string,
  Value = unknown,
> {
  readonly kind: "option";
  /**
   * The option's long flag without its leading dashes.
   */
  readonly name: Name;
  /**
   * The key of its value among the command's option values: `OptionKey`
   * of its name.
   */
  readonly key: OptionKey<Name>;
  readonly type: "boolean" | "string";
  readonly description?: PathLazy<string>;
  readonly short?: string;
  readonly placeholder?: string;
  readonly default?: Value;
  readonly required: boolean;
  /**
   * Whether help states it repeatable: each repeat of a string option adds its
   * items, a boolean one staying `true`.
   */
  readonly multiple: boolean;
  /**
   * The text splitting each value given into items.
   */
  readonly separator?: string;
  /**
   * Whether its value lists its items: a string option that is `multiple`
   * or has a separator.
   */
  readonly list: boolean;
  readonly choices?: PathLazy<readonly string[]>;
  /**
   * The options it cannot be used with, by name; stating it on one of the
   * two suffices, for the run as for help. Only an extension's option may
   * name one the run lacks.
   */
  readonly conflicts: readonly string[];
  // @debt the item `parse` returns is untyped, unlike an argument's: typing it needs `Value` split into item, list and presence as `ArgumentDeclaration` does
  /**
   * Maps each item given to a string option.
   */
  parse?(item: string): unknown;
}
