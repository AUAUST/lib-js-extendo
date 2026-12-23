import { describeError } from "#engine/operations/describeError.ts";
import { reportErrorStack } from "#engine/operations/reportErrorStack.ts";
import type { RunOutput } from "#engine/apis";

/**
 * Reports how an aborted run ended, `error`, at the debug level alone, once
 * `output` is open.
 */
export async function reportAbort(
  error: unknown,
  output: RunOutput,
): Promise<void> {
  await output.ensureOpen();

  const { reporter } = output;

  reporter.debug(describeError(error));

  reportErrorStack(error, reporter);
}
