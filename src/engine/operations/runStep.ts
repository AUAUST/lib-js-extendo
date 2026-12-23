import { withRunContext } from "#engine/operations/withRunContext.ts";
import type { RunContext } from "#declarations";
import type { Deferrals } from "#engine/apis";

/**
 * Calls `step` within `context`, awaits what the run deferred, then what `onError`
 * returns for what `step` threw, called as it throws.
 *
 * @throws {unknown} What `onError` returns throws.
 */
export async function runStep(
  step: () => Promise<void>,
  {
    context,
    deferrals,
    onError,
  }: {
    context: RunContext;
    deferrals: Deferrals;
    onError(error: unknown): () => Promise<void>;
  },
): Promise<void> {
  let recover: (() => Promise<void>) | undefined;

  try {
    await withRunContext(context, step);
  } catch (error) {
    recover = onError(error);
  }

  await deferrals.settle(recover);
}
