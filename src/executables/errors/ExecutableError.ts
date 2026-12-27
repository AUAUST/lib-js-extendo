import { join } from "@auaust/toolkit/array";
import { defined } from "@auaust/toolkit/object";
import { trim } from "@auaust/toolkit/string";

import type { ExecutableAnswer, ExecutableCall } from "#executables/types";

function describeEnd(
  commandLine: string,
  { exitCode, signal, stderr = "", unstarted }: ExecutableAnswer,
): string {
  if (unstarted !== undefined) {
    return `Cannot run ${commandLine}`;
  }

  const end = signal === undefined
    ? `exited with code ${exitCode}`
    : `was killed by ${signal}`;

  const details = trim(stderr);

  return `${commandLine} ${end}${details === "" ? "" : `: ${details}`}`;
}

/**
 * A program that did not start, was killed, or exited with a code its caller
 * does not accept.
 */
export class ExecutableError extends Error {
  readonly reason: "unstarted" | "killed" | "exited";
  readonly command: string;
  readonly args: readonly string[];
  /**
   * Set only when the program exited.
   */
  readonly exitCode: number | undefined;
  /**
   * Set only when the program was killed.
   */
  readonly signal: NodeJS.Signals | undefined;
  readonly stdout: string;
  readonly stderr: string;

  constructor(
    { command, args }: Pick<ExecutableCall, "command" | "args">,
    answer: ExecutableAnswer,
  ) {
    const {
      exitCode = 0,
      signal,
      stdout = "",
      stderr = "",
      unstarted,
    } = answer;

    super(
      describeEnd(join([command, ...args], " "), { ...answer, exitCode }),
      defined({ cause: unstarted }),
    );

    this.name = "ExecutableError";
    this.command = command;
    this.args = args;
    this.stdout = stdout;
    this.stderr = stderr;

    if (unstarted !== undefined) {
      this.reason = "unstarted";
    } else if (signal === undefined) {
      this.reason = "exited";
      this.exitCode = exitCode;
    } else {
      this.reason = "killed";
      this.signal = signal;
    }
  }
}
