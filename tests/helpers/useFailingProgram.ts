import { afterEach, beforeEach, vi } from "vitest";

import { command, program } from "#core";
import { createTestReporter } from "#tests/doubles/createTestReporter.ts";

const failing = command({
  name: "failing",
  action() {
    return Promise.resolve(() => {
      throw new Error("outer", { cause: new Error("inner") });
    });
  },
});

export function useFailingProgram() {
  let reporter = createTestReporter();

  beforeEach(() => {
    reporter = createTestReporter();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();

    process.exitCode = undefined;
  });

  function getReporter() {
    return reporter;
  }

  function createProgram() {
    return program({
      root: command({ name: "program", subcommands: [failing] }),
    });
  }

  function printed() {
    return reporter.messages.map(({ text }) => text).join("\n");
  }

  return {
    getReporter,
    createProgram,
    printed,
  };
}
