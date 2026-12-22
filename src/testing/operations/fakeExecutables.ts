import { join } from "@auaust/toolkit/array";
import type { MaybePromise } from "@auaust/toolkit/types";

import {
  getExecutableAnswers,
  type ExecutableAnswer,
  type ExecutableCall,
} from "#executables";

/**
 * Runs `run` with `respond` answering for each program it runs, whichever copy
 * of the library runs it, in place of a process: exit codes and failures reach
 * the caller as a process's do. `attach` is not called; `respond` may call it
 * with a child of its own.
 *
 * @throws {Error} When `respond` gives no answer for a program, even if the code
 * running it caught that failure.
 * @throws {unknown} What `run` throws.
 */
export async function fakeExecutables<Result>(
  respond: (call: ExecutableCall) => MaybePromise<ExecutableAnswer | undefined>,
  run: () => Promise<Result>,
): Promise<Result> {
  const unanswered = new AbortController();

  async function answer(call: ExecutableCall): Promise<ExecutableAnswer> {
    const given = await respond(call);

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
    return await getExecutableAnswers().run(answer, run);
  } finally {
    unanswered.signal.throwIfAborted();
  }
}
