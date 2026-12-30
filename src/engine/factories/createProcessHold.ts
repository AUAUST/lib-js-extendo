import { createDeferrals } from "#engine/factories/createDeferrals.ts";
import { createRunOutput } from "#engine/factories/createRunOutput.ts";
import { createRunWatch } from "#engine/factories/createRunWatch.ts";
import { dropClosedOutput } from "#engine/operations/dropClosedOutput.ts";
import { listenForAborts } from "#engine/operations/listenForAborts.ts";
import type { ProcessHold } from "#engine/apis";

/**
 * Takes hold of the process for a run printing through what `createRunOutput`
 * creates of `output`, and aborted by the process's signals or `signal`.
 *
 * @effectful
 */
export function createProcessHold(
  output: Parameters<typeof createRunOutput>,
  signal: AbortSignal | undefined,
): ProcessHold {
  const deferrals = createDeferrals();

  dropClosedOutput();

  const runOutput = createRunOutput(...output);

  const aborts = listenForAborts(signal, {
    end: () => deferrals.settle().finally(runOutput.finish),
    endAtOnce: runOutput.finishAtOnce,
  });

  const watch = createRunWatch(aborts.fail);

  return {
    deferrals,
    runOutput,
    watch,
    signal: aborts.signal,
    isAborted: aborts.isAborted,
    async end({ succession, failed }) {
      const isHandedOver = succession.isFound() && !failed;

      try {
        if (!isHandedOver) {
          await runOutput.finish();
        }
      } finally {
        await aborts
          .stopListening()
          .finally(deferrals.close)
          .finally(watch.stop);
      }

      if (isHandedOver && !aborts.isAborted()) {
        await succession.run();
      }
    },
  };
}
