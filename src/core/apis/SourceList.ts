/**
 * The entries of an iterable source, each read from it once.
 */
export interface SourceList {
  /**
   * The entry at `index`, or `undefined` past the last one.
   */
  at(
    index: number,
  ):
    | Promise<{ readonly value: unknown } | undefined>
    | { readonly value: unknown }
    | undefined;
}
