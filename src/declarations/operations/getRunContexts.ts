import { AsyncLocalStorage } from "node:async_hooks";

import { runContextsKey } from "#declarations/constants";
import type { ProvidedRunContexts } from "#declarations/types";

/**
 * The process's storage of the run contexts each run provides, which every copy
 * of the library shares whatever its protocol version.
 */
export function getRunContexts(): AsyncLocalStorage<ProvidedRunContexts> {
  const shared = (
    globalThis as {
      [runContextsKey]?: AsyncLocalStorage<ProvidedRunContexts>;
    }
  );

  return (shared[runContextsKey] ??= new AsyncLocalStorage());
}
