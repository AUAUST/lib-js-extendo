import type { MaybePromise } from "@auaust/toolkit/types";

import type { Loadable } from "#declarations/types/Loadable.ts";

/**
 * A `Loadable`, a promise of one, or a function returning either, given
 * `Parameters`, such as `const { name } = await import("…"); return name;`.
 */
export type Lazy<T, Parameters extends readonly unknown[] = []> =
  | MaybePromise<Loadable<T>>
  | ((...parameters: Parameters) => MaybePromise<Loadable<T>>);
