import type { Lazy } from "#core/types/Lazy.ts";

interface SourceIterable<
  T,
  Parameters extends readonly unknown[],
> extends Iterable<Source<T, Parameters>> {}

interface AsyncSourceIterable<
  T,
  Parameters extends readonly unknown[],
> extends AsyncIterable<Source<T, Parameters>> {}

/**
 * A `Lazy` of one item, or of an iterable or async iterable of items and
 * further sources.
 */
export type Source<T, Parameters extends readonly unknown[] = []> = Lazy<
  T | SourceIterable<T, Parameters> | AsyncSourceIterable<T, Parameters>,
  Parameters
>;
