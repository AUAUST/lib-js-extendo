import { createPendingReporter } from "#engine/factories/createPendingReporter.ts";
import type { RunOutput } from "#engine/apis";
import type { ReportEntry, ReportKind, Verbosity } from "#reports";
import type { OpenOutput, Output } from "#scenarios";

// @debt a second run in one process counts the first in its total time, timed from the process's start
function readProcessStart(): number {
  return 0;
}

/**
 * Creates the output of a run printing through `output` at the verbosity
 * `readVerbosity` reads at each report.
 *
 * @pure
 */
export function createRunOutput(
  output: Output,
  readVerbosity: () => Verbosity,
): RunOutput {
  const { reporter, settle } = createPendingReporter();

  let opened: OpenOutput | undefined;

  /** @effectful */
  async function open(request: Parameters<RunOutput["open"]>[0] = {}) {
    opened = await output.open({
      ...request,
      verbosity: readVerbosity,
      readStart: readProcessStart,
    });

    settle(opened.reporter);

    return opened;
  }

  /** @effectful */
  async function ensureOpen() {
    if (opened === undefined) {
      await open();
    }
  }

  /** @effectful */
  function print(entry: ReportEntry, kind: ReportKind) {
    if (readVerbosity() !== "silent") {
      opened?.print(entry, kind);
    }
  }

  /** @effectful */
  function finish() {
    opened?.finish();
  }

  return {
    reporter,
    open,
    ensureOpen,
    print,
    finish,
  };
}
