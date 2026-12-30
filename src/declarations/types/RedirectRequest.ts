import type { CommandPath } from "#declarations/types/CommandPath.ts";
import type { Resolution } from "#declarations/types/Resolution.ts";
import type { TakeOverRequest } from "#declarations/types/TakeOverRequest.ts";

/**
 * Where a run given no command stopped, and what redirecting it may read.
 */
export interface RedirectRequest extends Pick<TakeOverRequest, "commands"> {
  /**
   * The path of the group reached.
   */
  readonly path: CommandPath;
  /**
   * The arguments given after the program's name.
   */
  readonly args: readonly string[];
  /**
   * The arguments among them giving extensions' options, which stand before any
   * command's name to apply to the arguments answered.
   */
  readonly options: readonly string[];
  /**
   * The scenario the run's options, else the group, name to print for.
   */
  readonly scenario: string | undefined;
  /**
   * The scenario the run's environment calls for, whatever the run names;
   * `undefined` when its output detects none.
   */
  detectScenario(): Promise<string | undefined>;
  /**
   * What `args` would resolve to as one invocation, loading no action nor, when
   * `partial`, calling the command's `parse`.
   *
   * @throws {unknown} What breaks resolving them.
   */
  resolve(
    args: readonly string[],
    settings?: { readonly partial?: boolean },
  ): Promise<Resolution>;
}
