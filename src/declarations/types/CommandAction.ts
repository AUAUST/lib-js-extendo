import type { MaybePromise } from "@auaust/toolkit/types";

import type { Loadable } from "#declarations/types/Loadable.ts";

/**
 * A command's action given its parameters, or what loads it: a function called
 * with them that returns the action, a `Loadable`, to call with them again.
 */
export type CommandAction<Parameters extends readonly unknown[]> =
  | MaybePromise<
      Readonly<Record<"default", (...parameters: [...Parameters]) => unknown>>
    >
  | Promise<(...parameters: [...Parameters]) => unknown>
  | ((
      ...parameters: [...Parameters]
    ) =>
      | MaybePromise<void>
      | MaybePromise<Loadable<(...parameters: [...Parameters]) => unknown>>);
