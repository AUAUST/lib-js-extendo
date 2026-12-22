import { includes } from "@auaust/toolkit/array";

import { ExecutableError } from "#executables/errors/ExecutableError.ts";
import type {
  ExecutableAnswer,
  ExecutableCall,
  ExecutableResult,
} from "#executables/types";

/**
 * The result of `call`, which ended as `answer` states.
 *
 * @throws {ExecutableError} When the program did not start, was killed, or exited
 * with a code `call` does not accept.
 */
export function readAnswer(
  call: ExecutableCall,
  answer: ExecutableAnswer,
): ExecutableResult {
  const { passing = [0] } = call.options;
  const { exitCode = 0, signal, stdout = "", stderr = "", unstarted } = answer;

  const passes = passing === "any" || includes(passing, exitCode);

  if (unstarted !== undefined || signal !== undefined || !passes) {
    throw new ExecutableError(call, answer);
  }

  return {
    exitCode,
    stdout,
    stderr,
  };
}
