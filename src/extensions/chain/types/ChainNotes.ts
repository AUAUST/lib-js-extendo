/**
 * What a command states for chaining.
 */
export interface ChainNotes {
  /**
   * With `false`, a run never chains the command or one below, such as
   * one reading stdin.
   */
  readonly chainable?: boolean;
}
