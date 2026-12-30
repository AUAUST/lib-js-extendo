import type { Verbosity } from "#reports";
import type { OpenOutput } from "#scenarios/ports/OpenOutput.ts";

/**
 * Where a run prints: the scenarios it may name and how one opens.
 */
export interface Output {
  /**
   * The scenarios a run may name, as `--output` does.
   */
  readonly scenarios: readonly string[];
  /**
   * The scenario the run's environment calls for, which a run naming none prints
   * for; absent, nothing tells before it opens.
   */
  detect?(): Promise<string>;
  /**
   * Opens `scenario`, else the detected one.
   *
   * @throws {Error} When it has no printer.
   */
  open(request: {
    scenario?: string | undefined;
    /**
     * Read at each report.
     */
    verbosity(): Verbosity;
    /**
     * When the work a completion entry times started.
     */
    readStart(): number;
  }): Promise<OpenOutput>;
}
