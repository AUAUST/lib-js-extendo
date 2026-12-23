import { getRunContext, type Resolution } from "#declarations";
import { runPhases } from "#engine/constants";
import { callLazy } from "#engine/operations/callLazy.ts";
import { readClock } from "#engine/operations/readClock.ts";
import type { PhaseTimer } from "#engine/apis";

/**
 * Calls the action of the command `invocation` resolved to with its parameters;
 * when it returns a function, or a module whose default export is one, it
 * loaded the action, called in turn with them. A call loading nothing counts as
 * execution. An aborted run calls neither.
 *
 * @throws {TypeError} When the action is, or loads a module holding, no function.
 * @throws {unknown} What the action throws, or the abort's reason.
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

  const { signal } = getRunContext();

  signal.throwIfAborted();

  const start = readClock();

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

  signal.throwIfAborted();

  await timer.timeAsync(runPhases.execution, async () => {
    await run?.(...parameters);
  });
}
