import { withRunContext } from "#engine/operations/withRunContext.ts";
import type { RunContext } from "#declarations";
import type { Deferrals } from "#engine/apis";

/**
 * Calls `step` within `context`, awaits what the run deferred, then hands what
 * `step` threw to `onError`.
 *
 * @throws {unknown} What `onError` throws.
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
    onError(error: unknown): Promise<void>;
  },
): Promise<void> {
  let recover: (() => Promise<void>) | undefined;

  try {
    await withRunContext(context, step);
  } catch (error) {
    recover = () => onError(error);
  }

  try {
    await deferrals.settle();
  } finally {
    await recover?.();
  }
}
