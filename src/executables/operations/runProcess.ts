import { spawn, type ChildProcess } from "node:child_process";

import { noop } from "@auaust/toolkit";
import { toError } from "@auaust/toolkit/error";
import { attempt } from "@auaust/toolkit/function";
import { defined } from "@auaust/toolkit/object";

import { readAnswer } from "#executables/utils/readAnswer.ts";
import type {
  ExecutableAnswer,
  ExecutableCall,
  ExecutableOptions,
  ExecutableResult,
} from "#executables/types";

function awaitClose(child: ChildProcess): Promise<ExecutableAnswer> {
  let stdout = "";
  let stderr = "";

  child.stdout?.setEncoding("utf-8").on("data", (chunk: string) => {
    stdout += chunk;
  });

  child.stderr?.setEncoding("utf-8").on("data", (chunk: string) => {
    stderr += chunk;
  });

  return new Promise((resolve) => {
    child.on("error", (error) => {
      if (child.pid === undefined) {
        resolve({ unstarted: error });
      }
    });

    child.once("close", (exitCode, signal) => {
      resolve({
        stdout,
        stderr,
        ...defined({
          exitCode: exitCode ?? undefined,
          signal: signal ?? undefined,
        }),
      });
    });
  });
}

/**
 * Settles once `attach` does, its failure aborting `attachment`.
 */
async function attachTo(
  child: ChildProcess,
  attach: ExecutableOptions["attach"],
  attachment: AbortController,
): Promise<void> {
  try {
    await attach?.(child);
  } catch (error) {
    attachment.abort(error);
  }
}

/**
 * Runs `call` in a process of its own, settling once it has closed.
 *
 * @throws {ExecutableError} When the program did not start, was killed, or exited
 * with a code `call` does not accept.
 * @throws {unknown} What `attach` throws, or the reason of the call's `signal`
 * when it aborts, whichever came first.
 */
export async function runProcess(
  call: ExecutableCall,
): Promise<ExecutableResult> {
  const { command, args, options } = call;
  const { cwd, env, signal, input, attach } = options;

  const {
    stdio = [input === undefined ? "ignore" : "pipe", "pipe", "pipe"],
  } = options;

  const attachment = new AbortController();

  const ending = signal === undefined
    ? attachment.signal
    : AbortSignal.any([signal, attachment.signal]);

  const { result: child, error } = attempt(() => {
    return spawn(command, args, {
      stdio,
      signal: ending,
      ...defined({ cwd, env }),
    });
  });

  if (child === undefined) {
    return readAnswer(call, { unstarted: toError(error) });
  }

  const closed = awaitClose(child);

  child.stdin?.on("error", noop);

  if (input !== undefined || attach === undefined) {
    child.stdin?.end(input);
  }

  const attached = child.pid === undefined
    ? undefined
    : attachTo(child, attach, attachment);

  const answer = await closed;

  ending.throwIfAborted();

  const result = readAnswer(call, answer);

  await attached;

  ending.throwIfAborted();

  return result;
}
