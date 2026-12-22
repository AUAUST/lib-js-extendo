import { runPhases } from "#core/constants";
import { callLazy } from "#core/operations/callLazy.ts";
import { getRunContext } from "#core/operations/getRunContext.ts";
import type { PhaseTimer } from "#core/apis";
import type { Resolution } from "#core/types";

/**
 * Calls the action of the command `invocation` resolved to with its parameters;
 * when it returns a function, or a module whose default export is one,
 * it loaded the action, called in turn with them. A call loading nothing
 * counts as execution.
 *
 * @throws {TypeError} When the action is, or loads a module holding, no function.
 * @throws {unknown} What the action throws.
 */
export async function runAction(
  {
    declaration: { action, name },
    parameters,
  }: Extract<Resolution, { kind: "invocation" }>,
  timer: PhaseTimer,
): Promise<void> {
  if (action === undefined) {
    throw new Error(`The ${name} command resolved without an action`);
  }

  const start = performance.now();

  let phase: string = runPhases.action;
  let run: Awaited<ReturnType<typeof callLazy>>;

  try {
    run = await callLazy(
      action,
      parameters,
      `The action of the ${name} command`,
    );

    if (run === undefined) {
      return void (phase = runPhases.execution);
    }
  } finally {
    timer.add(phase, start);
  }

  getRunContext().signal.throwIfAborted();

  await timer.timeAsync(runPhases.execution, async () => {
    await run?.(...parameters);
  });
}
