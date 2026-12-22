import type { PathLazy } from "#declarations/types/PathLazy.ts";

/**
 * A positional argument of a command, its value an `Item`, a list of them when
 * `List`, else possibly `undefined` when `Optional`.
 */
export interface ArgumentDeclaration<
  Item = unknown,
  List extends boolean = boolean,
  Optional extends boolean = boolean,
> {
  readonly kind: "argument";
  readonly name: string;
  readonly description?: PathLazy<string>;
  readonly optional: Optional;
  readonly variadic: boolean;
  /**
   * The text splitting each value given into items.
   */
  readonly separator?: string;
  /**
   * Whether its value lists its items: it is variadic or has a separator.
   */
  readonly list: List;
  readonly choices?: PathLazy<readonly string[]>;
  /**
   * Maps each item given.
   */
  parse?(item: string): Item;
}
