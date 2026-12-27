import { join, map } from "@auaust/toolkit/array";

import {
  CommandUsageError,
  type ExtensionDeclaration,
  type Resolution,
} from "#declarations";
import { runPhases } from "#engine/constants";
import { createPhaseTimer } from "#engine/factories/createPhaseTimer.ts";
import { runAction } from "#engine/operations/runAction.ts";
import { runEngine } from "#engine/operations/runEngine.ts";
import type { PhaseTimer } from "#engine/apis";

function joinErrors(errors: readonly CommandUsageError[]): CommandUsageError {
  const [first, ...others] = errors;

  if (first === undefined) {
    throw new Error("A failed resolution holds no usage error");
  }

  return others.length === 0
    ? first
    : new CommandUsageError(
        join(
          map(errors, ({ message }) => message),
          "\n",
        ),
      );
}

async function execute(
  resolution: Resolution,
  extensions: readonly ExtensionDeclaration[],
  timer: PhaseTimer,
): Promise<void> {
  switch (resolution.kind) {
    case "failure": {
      const { request } = resolution;

      for (const extension of extensions) {
        const { takeOver: declared } = extension;

        if (declared?.answersFailure?.(request) === true) {
          await runEngine(extension, declared.engine, request);
        }
      }

      throw joinErrors(resolution.errors);
    }

    case "takeOver": {
      const { extension, request } = resolution;
      const { takeOver: declared } = extension;

      if (declared === undefined) {
        throw new Error(`The ${extension.name} extension takes over nothing`);
      }

      return timer.timeAsync(runPhases.execution, () => {
        return runEngine(extension, declared.engine, request);
      });
    }

    case "invocation": {
      return runAction(resolution, timer);
    }
  }
}

/**
 * Lets the extension `resolution` triggers answer, or loads and runs its command's
 * action, within the caller's run context, never exiting the process.
 *
 * @throws {CommandUsageError} Every usage error the resolution holds, joined in
 * one when several, after each extension answering the failure.
 * @throws {unknown} What the action throws.
 */
export async function executeResolution(
  resolution: Resolution,
  {
    extensions,
    scope,
  }: {
    readonly extensions: readonly ExtensionDeclaration[];
    /**
     * Prefixes the names of the action loading and execution measures.
     */
    readonly scope?: string;
  },
): Promise<void> {
  const timer = createPhaseTimer(scope);

  try {
    await execute(resolution, extensions, timer);
  } finally {
    timer.measure();
  }
}
