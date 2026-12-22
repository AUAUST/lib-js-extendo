import type { CommandPath } from "#core/types/CommandPath.ts";
import type { Lazy } from "#core/types/Lazy.ts";

/**
 * A positional argument of a command, its value an `Item`, a list of them when
 * `List`, else possibly `undefined` when `Optional`.
 */
export interface ArgumentDeclaration<
  Item = unknown,
  List extends boolean = boolean,
  Optional extends boolean = boolean,
> {
  readonly name: string;
  readonly description?: Lazy<string, [path: CommandPath]>;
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
  readonly choices?: Lazy<readonly string[], [path: CommandPath]>;
  /**
   * Maps each item given.
   */
  parse?(item: string): Item;
}
