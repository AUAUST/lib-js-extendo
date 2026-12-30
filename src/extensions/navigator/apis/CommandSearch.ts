import type { CommandRow } from "#extensions/navigator/types";

/**
 * The commands below a group, found level by level while a person types.
 */
export interface CommandSearch {
  /**
   * Those found so far matching every word of `typed`, by path before by
   * description, plumbing last.
   */
  match(typed: string): readonly CommandRow[];
  /**
   * Whether groups are left to open.
   */
  isRunning(): boolean;
  /**
   * Starts opening the groups unless it did, calling `onFound` after each.
   */
  start(onFound: () => void): void;
  /**
   * Opens no further group.
   */
  stop(): void;
}
