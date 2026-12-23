import { createExecutable, ExecutableError } from "#executables";
import type { File } from "#discovery/types";

// @debt an interrupted run dies without awaiting the child, which may still be cleaning up
/**
 * Runs `file` with `args` in a Node process of the running Node, sharing the
 * terminal; a signal ending it is raised again on the running process.
 *
 * @returns The exit code, 1 when a signal ended it.
 * @throws {ExecutableError} When the process does not start.
 * @throws {unknown} The reason of `signal` when it aborts the run.
 */
export async function runNodeFile(
  file: File,
  args: readonly string[],
  { signal }: { signal: AbortSignal },
): Promise<number> {
  const node = createExecutable(process.execPath, {
    stdio: "inherit",
    passing: "any",
  });

  try {
    const { exitCode } = await node([file, ...args], { signal });

    return exitCode;
  } catch (error) {
    if (!(error instanceof ExecutableError) || error.signal === undefined) {
      throw error;
    }

    process.kill(process.pid, error.signal);

    return 1;
  }
}
