import { isArray, isObject, isString } from "@auaust/toolkit";
import { join } from "@auaust/toolkit/array";
import type { MaybePromise } from "@auaust/toolkit/types";

import {
  getExecutableAnswers,
  type ExecutableAnswer,
  type ExecutableCall,
} from "#executables";

/**
 * @throws {TypeError} When `answer`, given for `line`, is no answer.
 */
function checkAnswer(answer: ExecutableAnswer, line: string): void {
  const { inspect } = process.getBuiltinModule("node:util");

  if (!isObject(answer) || isArray(answer) || answer instanceof Error) {
    throw new TypeError(
      `The answer for ${line} is no object stating how it ended: ${inspect(answer, { depth: 0 })}`,
    );
  }

  const { exitCode = 0, stdout = "", stderr = "" } = answer;

  if (!Number.isInteger(exitCode)) {
    throw new TypeError(
      `The answer for ${line} has an exit code that is no integer: ${inspect(exitCode)}`,
    );
  }

  if (!isString(stdout) || !isString(stderr)) {
    throw new TypeError(`The answer for ${line} has an output that is no text`);
  }
}

// @debt a real program's failure `respond` lets through is no instance of the caller's `ExecutableError` when another copy of the library runs the caller
/**
 * Runs `run` with `respond` answering for its programs, whichever copy of the
 * library runs them, failures included. `respond` runs outside this double:
 * its programs are real, or answered by an enclosing one. Only `respond`
 * may call `attach`.
 *
 * @throws {Error} When `respond` gives no answer, even if `run` caught that.
 * @throws {unknown} What `run` throws, a `TypeError` from its calls for an answer
 * of the wrong shape included.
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

    const line = join([call.command, ...call.args], " ");

    if (given !== undefined) {
      checkAnswer(given, line);

      return given;
    }

    const failure = new Error(`No answer given for ${line}`);

    unanswered.abort(failure);

    throw failure;
  }

  try {
    return await answers.run(answer, run);
  } finally {
    unanswered.signal.throwIfAborted();
  }
}
