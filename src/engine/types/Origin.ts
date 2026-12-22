/**
 * Where a group takes an entry from: one of its positions, or a command
 * source below it.
 */
export interface Origin {
  /**
   * Names it in errors.
   */
  readonly label: string;
  readonly shadowable: boolean;
  /**
   * Whether an extension provides it.
   */
  readonly reserved: boolean;
  /**
   * What declares it, telling apart origins of one label.
   */
  readonly key: unknown;
}
