import type { HandOver } from "#engine/types";

/**
 * What runs a run's arguments in its place, once something does.
 */
export interface Succession {
  /**
   * Asks for a successor, returning whether there is one.
   */
  isHandedOver(request: Parameters<HandOver>[0]): Promise<boolean>;
  /**
   * Whether a successor was found.
   */
  isFound(): boolean;
  /**
   * Runs the successor found, if any.
   */
  run(): Promise<void>;
}
