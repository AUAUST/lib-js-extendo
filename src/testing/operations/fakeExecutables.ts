import { join } from "@auaust/toolkit/array";
import type { MaybePromise } from "@auaust/toolkit/types";

import {
  getExecutableAnswers,
  type ExecutableAnswer,
  type ExecutableCall,
} from "#executables";

// @debt a real program's failure `respond` lets through is no instance of the caller's `ExecutableError` when another copy of the library runs the caller
/**
 * Runs `run` with `respond` answering for its programs, whichever copy of the
 * library runs them, failures included. `respond` runs outside this double:
 * its programs are real, or answered by an enclosing one. Only `respond`
 * may call `attach`.
 *
 * @throws {Error} When `respond` gives no answer, even if `run` caught that.
 * @throws {unknown} What `run` throws.
 */
export async function fakeExecutables<Result>(
  respond: (call: ExecutableCall) => MaybePromise<ExecutableAnswer | undefined>,
  run: () => Promise<Result>,
): Promise<Result> {
  const answers = getExecutableAnswers();
  const outer = answers.getStore();
  const unanswered = new AbortController();

  async function answer(call: ExecutableCall): Promise<ExecutableAnswer> {
    const given = await answers.run(outer, respond, call);

    if (given !== undefined) {
      return given;
    }

    const failure = new Error(
      `No answer given for ${join([call.command, ...call.args], " ")}`,
    );

    unanswered.abort(failure);

    throw failure;
  }

  try {
    return await answers.run(answer, run);
  } finally {
    unanswered.signal.throwIfAborted();
  }
}
