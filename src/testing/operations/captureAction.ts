import { command, program } from "#declarations";
import { captureProgram } from "#testing/operations/captureProgram.ts";
import type { CapturedRun, CaptureSettings } from "#testing/types";

/**
 * Runs `action` within the run context of a program's only command, on `args`,
 * the options of extensions, handing back what `captureProgram` does.
 */
export function captureAction(
  action: () => unknown,
  args: readonly string[] = [],
  settings: CaptureSettings = {},
): Promise<CapturedRun> {
  return captureProgram(
    program({
      root: command({
        name: "action",
        async action() {
          await action();
        },
      }),
    }),
    args,
    settings,
  );
}
