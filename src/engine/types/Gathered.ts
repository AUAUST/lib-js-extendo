/**
 * What several loads yield: the values loaded and the errors of those
 * failing, each in order.
 */
export interface Gathered<Value = unknown> {
  readonly values: readonly Value[];
  readonly failures: readonly unknown[];
}
