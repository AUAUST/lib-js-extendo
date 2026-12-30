import type { RunExtensions } from "#defaults";
import type { RunSettings } from "#engine";
import type { Verbosity } from "#reports";

/**
 * How a captured run runs, with the default extensions unless it names its own.
 */
export interface CaptureSettings extends Omit<
  RunSettings,
  "argv" | "extensions"
> {
  /**
   * The extensions of the run, as `runProgram` takes them.
   */
  readonly extensions?: RunExtensions;
  /**
   * The verbosity whose reports the run captures while neither its options nor
   * its debug variable set one.
   */
  readonly verbosity?: Verbosity;
}
