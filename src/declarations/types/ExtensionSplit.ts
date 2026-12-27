import type { SplitEngine } from "#declarations/ports";
import type { Lazy } from "#declarations/types/Lazy.ts";

/**
 * How an extension splits a run's arguments into several invocations.
 */
export interface ExtensionSplit {
  /**
   * The name of the extension's option whose bare flag separates invocations,
   * wherever it stands but after the name of a forwarding command the run starts
   * with, which receives it as given: no command parses it.
   */
  readonly option: string;
  /**
   * What splits the arguments, loaded once they hold the separator.
   */
  readonly engine: Lazy<SplitEngine>;
}
