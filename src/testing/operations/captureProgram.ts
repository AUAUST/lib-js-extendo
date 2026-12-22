import { join } from "@auaust/toolkit/array";
import { keys } from "@auaust/toolkit/object";

import { runProgram } from "#defaults";
import { createTimedReporter, renderDenseEntry, type Printer } from "#reports";
import { defaultScenarios, type Output } from "#scenarios";
import { processCaptures } from "#testing/services/processCaptures.ts";
import type { ProgramDeclaration } from "#core";
import type {
  CapturedReport,
  CapturedRun,
  CaptureSettings,
  ProcessCapture,
} from "#testing/types";

/**
 * Runs `program` on `args`, the arguments after its name, as `runProgram` does,
 * handing back its reports and outcome in place of printing them and setting the
 * process's exit code; never rejects for a failure of the run.
 */
export async function captureProgram(
  program: ProgramDeclaration,
  args: readonly string[] = [],
  { verbosity: unset = "default", onError, ...settings }: CaptureSettings = {},
): Promise<CapturedRun> {
  const reports: CapturedReport[] = [];
  const written: string[] = [];

  let failure: unknown;

  const capture: ProcessCapture = {
    exitCode: undefined,
    write(text) {
      written.push(text);
    },
  };

  const printer: Printer = {
    print(entry, kind) {
      const text = join(renderDenseEntry(entry), "\n");

      reports.push({
        kind,
        entry,
        text,
      });

      if (text !== "") {
        capture.write(`${text}\n`);
      }
    },
  };

  const output: Output = {
    scenarios: keys(defaultScenarios),
    open({ verbosity, readStart }) {
      function report(start: () => number) {
        return createTimedReporter(printer, {
          verbosity() {
            const set = verbosity();

            return set === "default" ? unset : set;
          },
          readStart: start,
        });
      }

      return Promise.resolve({
        reporter: report(readStart),
        print: printer.print,
        fork: (request) => Promise.resolve(report(request.readStart)),
        finish() {},
      });
    },
  };

  await processCaptures.run(capture, () => {
    return runProgram(program, {
      ...settings,
      output,
      argv: ["node", program.root.name, ...args],
      onError(error, failed) {
        failure ??= error;

        return onError === undefined ? failed.report() : onError(error, failed);
      },
    });
  });

  return {
    reports,
    output: join(written, ""),
    exitCode: Number(capture.exitCode ?? 0),
    failure,
  };
}
