import type { ProgramInspector } from "#declarations/apis/ProgramInspector.ts";
import type { RunSlot } from "#declarations/types";
import type { Reporter } from "#reports";

/**
 * The program run every invocation of a chain shares: its run-wide reporter, the
 * settings consumers may change and the values its slots hold.
 */
export interface Run {
  /**
   * The run's own reporter, outside any invocation of a chain.
   */
  readonly reporter: Reporter;
  /**
   * The program's commands, once the arguments resolved, for every invocation.
   */
  readonly program?: ProgramInspector;
  /**
   * Sets the run's verbosity to `debug` for the reports that follow, unless a
   * verbosity flag sets it.
   */
  enableDebug(): void;
  /**
   * The value `slot` holds for this run, created by its `create` on the run's
   * first read of it, even one made before `program` exists.
   */
  read<Value>(slot: RunSlot<Value>): Value;
  /**
   * Awaits `cleanup` before the run ends, as the `defer` function does, which
   * fails clearly where an older copy of the library lacks this.
   */
  defer?(cleanup: () => unknown): AsyncDisposable;
}
