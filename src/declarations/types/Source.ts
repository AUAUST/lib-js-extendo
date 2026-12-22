import type { Lazy } from "#declarations/types/Lazy.ts";

interface SourceList<
  T,
  Parameters extends readonly unknown[],
> extends ReadonlyArray<Source<T, Parameters>> {}

/**
 * A `Lazy` of one item, or of a list of items and further sources.
 */
export type Source<T, Parameters extends readonly unknown[] = []> = Lazy<
  T | SourceList<T, Parameters>,
  Parameters
>;
