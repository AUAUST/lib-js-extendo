/**
 * A row of a list a person picks from.
 */
export interface PromptRow<Value extends object> {
  readonly value: Value;
  readonly label: string;
  /**
   * Whether it shows without being pickable.
   */
  readonly disabled?: boolean;
}
