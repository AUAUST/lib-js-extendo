import type { RunSettings } from "#engine";
import type { Verbosity } from "#reports";

/**
 * How a captured run runs, with the default extensions unless it names its own.
 */
export interface CaptureSettings extends Omit<RunSettings, "argv"> {
  /**
   * The verbosity whose reports the run captures while neither its options nor
   * its debug variable set one.
   */
  readonly verbosity?: Verbosity;
}
