import type { ReachedCommand } from "#engine/types/ReachedCommand.ts";

/**
 * Asked each time a run's arguments resolve, before anything acts on them: what it
 * answers, unless `undefined`, runs `args` once the run ended printing nothing.
 */
export type HandOver = (request: {
  /**
   * The arguments after the program's name.
   */
  readonly args: readonly string[];
  /**
   * The command each invocation of the arguments leads to; none when
   * nothing tells.
   */
  readonly reached: readonly ReachedCommand[];
}) => Promise<(() => Promise<void>) | undefined>;
