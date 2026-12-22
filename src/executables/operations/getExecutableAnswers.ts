import { AsyncLocalStorage } from "node:async_hooks";

import { executableAnswersKey } from "#executables/constants";
import type { ExecutableResponder } from "#executables/types";

// @debt repeats `getRunContexts`: no layer below both holds a storage shared by every copy under a key
/**
 * The process's storage of what answers for programs in place of processes, which
 * every copy of the library shares, holding `undefined` where processes run.
 */
export function getExecutableAnswers(): AsyncLocalStorage<
  ExecutableResponder | undefined
> {
  const shared = (
    globalThis as {
      [executableAnswersKey]?: AsyncLocalStorage<
        ExecutableResponder | undefined
      >;
    }
  );

  return (shared[executableAnswersKey] ??= new AsyncLocalStorage());
}
