import { onTestFinished } from "vitest";

import { isError } from "@auaust/toolkit/error";

import { program, type CommandDeclaration } from "#core";
import { captureProgram } from "#testing";
import { createTestReporter } from "#tests/doubles/createTestReporter.ts";

export async function runDefinition(
  declaration: CommandDeclaration,
  ...args: string[]
): Promise<ReturnType<typeof createTestReporter>> {
  const controller = new AbortController();
  const reporter = createTestReporter();

  onTestFinished(() => {
    controller.abort();
  });

  const {
    reports,
    exitCode,
    failure,
  } = await captureProgram(program({ root: declaration }), args, {
    signal: controller.signal,
    verbosity: "debug",
  });

  if (failure !== undefined) {
    throw isError(failure)
      ? failure
      : new Error("The run threw no error object", { cause: failure });
  }

  for (const { entry, kind } of reports) {
    reporter.printer.print(entry, kind);
  }

  if (exitCode !== 0) {
    process.exitCode = exitCode;
  }

  return reporter;
}
