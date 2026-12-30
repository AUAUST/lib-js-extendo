import { interruptedExitCode } from "#engine/constants";
import { runStep } from "#engine/operations/runStep.ts";
import { isFailingExitCode } from "#engine/utils/isFailingExitCode.ts";
import type { RunWatch } from "#engine/apis";

/**
 * Executes a run, named in failures as `describe` states, then, unless aborted or
 * handed over, lets `wrap` report on it, `step.onError` handling each failure,
 * then sets the exit code of an aborted one not failing already.
 *
 * @throws {unknown} What `step.onError` returns throws.
 */
export async function runSteps(
  {
    execute,
    wrap,
    describe,
  }: {
    execute(): Promise<void>;
    wrap(): Promise<void>;
    describe(): string;
  },
  {
    watch,
    isAborted,
    isHandedOver,
    step,
  }: {
    watch: RunWatch;
    isAborted(): boolean;
    isHandedOver(): boolean;
    step: Parameters<typeof runStep>[1];
  },
): Promise<void> {
  await runStep(() => watch.guard(execute, describe), step);

  if (!isAborted() && !isHandedOver()) {
    await runStep(() => watch.guard(wrap, () => "Reporting on the run"), step);
  }

  for (const error of watch.takeErrors()) {
    await step.onError(error)();
  }

  if (isAborted() && !isFailingExitCode(process.exitCode)) {
    process.exitCode = interruptedExitCode;
  }
}
