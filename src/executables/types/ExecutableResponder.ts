import type { MaybePromise } from "@auaust/toolkit/types";

import type { ExecutableAnswer } from "#executables/types/ExecutableAnswer.ts";
import type { ExecutableCall } from "#executables/types/ExecutableCall.ts";

/**
 * Answers for a program in place of its process.
 */
export type ExecutableResponder = (
  call: ExecutableCall,
) => MaybePromise<ExecutableAnswer>;
