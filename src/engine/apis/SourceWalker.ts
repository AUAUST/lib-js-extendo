import type { CommandPath } from "#declarations";
import type { Origin, Step } from "#engine/types";

/**
 * Reads the entries a command source provides, through every source it nests;
 * one failing to load yields a failure in its place.
 */
export interface SourceWalker {
  /**
   * The entries of `source`, provided by `origin` to the group at `path`, in
   * order, each read only once asked for; a source able to answer for `name`
   * yields its answer alone.
   */
  walk(
    source: unknown,
    origin: Origin,
    path: CommandPath,
    name: string,
  ): AsyncGenerator<Step>;
  /**
   * Every entry of `source`, provided by `origin` to the group at `path`, in
   * order, nested sources loading concurrently.
   */
  collect(
    source: unknown,
    origin: Origin,
    path: CommandPath,
  ): Promise<readonly Step[]>;
}
