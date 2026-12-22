import type { CommandPath, OpenedSource } from "#core/types";

/**
 * Reads the lazy inputs commands declare, calling each function once per path it
 * is given and consuming each iterable once.
 */
export interface SourceReader {
  /**
   * The value `lazy` holds, a function called with `path` when given.
   */
  load(lazy: unknown, path?: CommandPath): Promise<unknown>;
  /**
   * One level of `source`, loaded.
   */
  open(source: unknown, path?: CommandPath): Promise<OpenedSource>;
  /**
   * Every item `source` holds, in order, sibling sources loading concurrently;
   * the errors of those failing to load are kept apart.
   *
   * @throws {never}
   */
  gather(
    source: unknown,
    path?: CommandPath,
  ): Promise<{
    readonly values: readonly unknown[];
    readonly failures: readonly unknown[];
  }>;
}
