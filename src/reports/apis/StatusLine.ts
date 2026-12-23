import type { ProgressEntry } from "#entries";

/**
 * The terminal line showing a run's current progress, updated in place below
 * what the run printed.
 */
export interface StatusLine {
  /**
   * Shows `progress` in place of the last one, with the time since its text last
   * changed, until hidden.
   */
  show(progress: ProgressEntry): void;
  /**
   * Erases the line, leaving the cursor where it started.
   */
  hide(): void;
  /**
   * Hides the line and forgets its text, the time of the next one starting over.
   */
  clear(): void;
}
