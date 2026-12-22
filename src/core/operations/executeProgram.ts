import { runPhases } from "#core/constants";
import { CommandUsageError } from "#core/errors/CommandUsageError.ts";
import { createPhaseTimer } from "#core/factories/createPhaseTimer.ts";
import { createProgramInspector } from "#core/factories/createProgramInspector.ts";
import { composeProgram } from "#core/operations/composeProgram.ts";
import { getRunContext } from "#core/operations/getRunContext.ts";
import { readCommandMemory } from "#core/operations/readCommandMemory.ts";
import { runAction } from "#core/operations/runAction.ts";
import { runEngine } from "#core/operations/runEngine.ts";
import { withRunContext } from "#core/operations/withRunContext.ts";
import type { PhaseTimer } from "#core/apis";
import type {
  ExtensionDeclaration,
  ProgramDeclaration,
  Resolution,
  ResolutionSettings,
} from "#core/types";

function joinErrors(errors: readonly CommandUsageError[]): CommandUsageError {
  const [first, ...others] = errors;

  if (first === undefined) {
    throw new Error("A failed resolution holds no usage error");
  }

  return others.length === 0
    ? first
    : new CommandUsageError(
        errors
          .map(({ message }) => {
            return message;
          })
          .join("\n"),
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
export async function executeProgram(
  program: ProgramDeclaration,
  resolution: Resolution,
  {
    output,
    extensions = [],
    scope,
  }: ResolutionSettings & {
    /**
     * Prefixes the names of the action loading and execution measures.
     */
    readonly scope?: string;
  },
): Promise<void> {
  const timer = createPhaseTimer(scope);

  try {
    const context = getRunContext();
    const memory = readCommandMemory();

    const inspector = createProgramInspector(
      await composeProgram(program, { output, extensions }, memory),
      {
        memory,
        extensions,
        values: resolution.values,
      },
    );

    await withRunContext(
      {
        ...context,
        run: { ...context.run, program: inspector },
      },
      () => {
        return execute(resolution, extensions, timer);
      },
    );
  } finally {
    timer.measure();
  }
}
