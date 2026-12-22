/**
 * What an extension states of a command to whatever describes commands,
 * such as help.
 */
export interface CommandRemark {
  /**
   * Named facts, for what reads data.
   */
  readonly data: Readonly<Record<string, unknown>>;
  /**
   * What people read of it, when worth stating.
   */
  readonly text?: string;
}
