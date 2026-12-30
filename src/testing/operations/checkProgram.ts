import { keys } from "@auaust/toolkit/object";

import { command, program, type ProgramDeclaration } from "#declarations";
import { loadExtensions } from "#defaults";
import { checkDeclarations, type ProgramCheck } from "#engine";
import { defaultScenarios } from "#scenarios";
import { captureProgram } from "#testing/operations/captureProgram.ts";
import type { CheckSettings } from "#testing/types";

/**
 * Loads every declaration of `checked` and checks what a run checks of each
 * command it resolves, plumbing included, calling no action and printing nothing.
 * Hands back the commands unavailable in this environment.
 *
 * @throws {unknown} The only mistake found, or an `AggregateError` whose message
 * lists them all, each naming its command's full path.
 */
export async function checkProgram(
  checked: ProgramDeclaration,
  { extensions }: CheckSettings = {},
): Promise<ProgramCheck> {
  const checks: ProgramCheck[] = [];

  const { failure } = await captureProgram(
    program({
      root: command({
        name: checked.root.name,
        async action() {
          checks.push(
            await checkDeclarations(checked, {
              output: { scenarios: keys(defaultScenarios) },
              extensions: await loadExtensions(extensions),
            }),
          );
        },
      }),
    }),
    [],
    { extensions: [] },
  );

  const [check] = checks;

  if (failure !== undefined || check === undefined) {
    const thrown: unknown = (
      failure ?? new Error("The check was aborted before it ended")
    );

    throw thrown;
  }

  return check;
}
