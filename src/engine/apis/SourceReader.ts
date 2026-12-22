import type { CommandPath } from "#declarations";
import type { Gathered } from "#engine/types";

/**
 * Reads the lazy inputs commands declare, calling each function once per
 * path it is given.
 */
export interface SourceReader {
  /**
   * The value `lazy` holds, a function called with `path` when given.
   */
  load(lazy: unknown, path?: CommandPath): Promise<unknown>;
  /**
   * Every item `source` holds, in order, sibling sources loading concurrently;
   * the errors of those failing to load are kept apart.
   *
   * @throws {never}
   */
  gather(source: unknown, path?: CommandPath): Promise<Gathered>;
}
