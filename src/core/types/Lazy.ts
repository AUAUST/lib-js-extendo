import type { MaybePromise } from "@auaust/toolkit/types";

import type { Loadable } from "#core/types/Loadable.ts";

/**
 * A value, a promise of it, a module exporting it, or a function returning any
 * of these, given `Parameters`.
 */
export type Lazy<T, Parameters extends readonly unknown[] = []> =
  | MaybePromise<Loadable<T>>
  | ((...parameters: Parameters) => MaybePromise<Loadable<T>>);
