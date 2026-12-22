import type { CommandPath } from "#declarations/types/CommandPath.ts";
import type { Lazy } from "#declarations/types/Lazy.ts";

/**
 * A `Lazy` whose function receives the path of the command holding it.
 */
export type PathLazy<T> = Lazy<T, [path: CommandPath]>;
