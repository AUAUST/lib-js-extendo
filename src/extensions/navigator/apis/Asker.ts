import type { PromptStreams } from "#extensions/navigator/types";

/**
 * Runs the prompts of a library that neither closes one when its input ends,
 * tells Escape from Ctrl-C, nor forgets the signal of one answered.
 */
export interface Asker {
  /**
   * What `prompt` answers, `undefined` once the person steps back with Escape;
   * `fail` closes it for an error.
   *
   * @throws {NavigatorLeft} When the input ends, as by Ctrl-D.
   * @throws {unknown} What `fail` receives, or the abort's reason once the run
   * aborts, as Ctrl-C has it do.
   */
  ask<Answer>(
    prompt: (
      streams: PromptStreams,
      fail: (error: unknown) => void,
    ) => Promise<Answer | symbol>,
  ): Promise<Answer | undefined>;
}
