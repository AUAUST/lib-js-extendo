import { defined } from "@auaust/toolkit/object";

import { getExecutableAnswers } from "#executables/operations/getExecutableAnswers.ts";
import { runProcess } from "#executables/operations/runProcess.ts";
import { isStdinPiped } from "#executables/utils/isStdinPiped.ts";
import { readAnswer } from "#executables/utils/readAnswer.ts";
import type {
  Executable,
  ExecutableCall,
  ExecutableOptions,
  ExecutableResult,
} from "#executables/types";

async function runCall(call: ExecutableCall): Promise<ExecutableResult> {
  const { signal, input, stdio } = call.options;

  if (input !== undefined && stdio !== undefined && !isStdinPiped(stdio)) {
    throw new TypeError(
      `Cannot write input to ${call.command}: its stdin is not piped`,
    );
  }

  signal?.throwIfAborted();

  const respond = getExecutableAnswers().getStore();

  if (respond === undefined) {
    return runProcess(call);
  }

  const answer = await respond(call);

  signal?.throwIfAborted();

  return readAnswer(call, answer);
}

/**
 * A function running `command`, a program's name or path, its arguments
 * following those of `defaults` and its options each replacing the default
 * one unless `undefined`.
 *
 * @throws {ExecutableError} From a call, when the program does not start, is
 * killed, or exits with a code outside `passing`.
 * @throws {unknown} From a call, the reason of its `signal` once the aborted
 * program has closed, or what its `attach` throws.
 */
export function createExecutable(
  command: string,
  {
    args: leading = [],
    ...defaults
  }: ExecutableOptions & {
    /**
     * The arguments before those of each call.
     */
    readonly args?: readonly string[] | undefined;
  } = {},
): Executable {
  return (args = [], options = {}) => {
    return runCall({
      command,
      args: [...leading, ...args],
      options: { ...defined(defaults), ...defined(options) },
    });
  };
}
