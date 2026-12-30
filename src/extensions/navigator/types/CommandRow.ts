import type { Place } from "#extensions/navigator/types/Place.ts";

/**
 * A command as the navigator lists it.
 */
export interface CommandRow extends Place {
  readonly kind: "command";
  /**
   * Its description, empty without one or when it fails to load.
   */
  readonly description: string;
  /**
   * Whether it opens on commands of its own.
   */
  readonly group: boolean;
  /**
   * Whether it, or a command above it, is plumbing.
   */
  readonly plumbing: boolean;
}
