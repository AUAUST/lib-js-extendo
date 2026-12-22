import type { ChildProcess, StdioOptions } from "node:child_process";

/**
 * How a program runs, an `undefined` option being one not given.
 */
export interface ExecutableOptions {
  readonly cwd?: string | URL | undefined;
  /**
   * Replaces the process's environment, as Node's does.
   */
  readonly env?: NodeJS.ProcessEnv | undefined;
  /**
   * Kills the program when it aborts; the call then rejects with its reason once
   * the program has closed.
   */
  readonly signal?: AbortSignal | undefined;
  /**
   * Text written to stdin, which `stdio` must leave piped.
   */
  readonly input?: string | undefined;
  /**
   * Node's own; by default, output is captured and stdin is empty without `input`.
   */
  readonly stdio?: StdioOptions | undefined;
  /**
   * The exit codes the call resolves on, `[0]` by default. A program killed by
   * a signal fails even with `"any"`.
   */
  readonly passing?: readonly number[] | "any" | undefined;
  /**
   * Works with the started program, killed when this fails, before the call
   * settles; ends a piped stdin unless `input` does.
   */
  readonly attach?: ((child: ChildProcess) => Promise<void>) | undefined;
}
