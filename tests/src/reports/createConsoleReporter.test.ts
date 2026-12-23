import { describe, expect, test } from "vitest";

import { createConsoleReporter, type Verbosity } from "@auaust/extendo/reports";

import { captureStreams } from "#tests/helpers/captureStreams.ts";

describe("createConsoleReporter", () => {
  test("writes warnings to stderr with their source and fix", () => {
    const { stdout, stderr } = captureStreams();

    createConsoleReporter().warn("text", { source: "a.json", fix: "do x" });

    expect(stderr()).toBe("a.json: text\n  do x\n");
    expect(stdout()).toBe("");
  });

  test("writes results to stdout", () => {
    const { stdout } = captureStreams();

    createConsoleReporter().log("done");

    expect(stdout()).toBe("done\n");
  });

  test("writes each report only while its level is shown", () => {
    const { stdout, stderr } = captureStreams();

    let verbosity: Verbosity = "default";

    const reporter = createConsoleReporter({
      verbosity: () => {
        return verbosity;
      },
    });

    reporter.info("hidden");
    reporter.debug("hidden");

    expect(stderr()).toBe("");

    verbosity = "silent";
    reporter.error("hidden");
    reporter.log("hidden");

    expect(stderr()).toBe("");
    expect(stdout()).toBe("");

    verbosity = "debug";
    reporter.info("progress");
    reporter.debug("stack");

    expect(stderr()).toBe("progress\nstack\n");
  });

  test("refuses what is neither text nor an entry, keeping an error as the cause", () => {
    const reporter = createConsoleReporter();
    const lost = new Error("boo");

    expect(() => {
      // @ts-expect-error an error is no report
      reporter.error(lost);
    }).toThrow(expect.objectContaining({ cause: lost }));

    expect(() => {
      // @ts-expect-error undefined is no report
      reporter.error(undefined);
    }).toThrow("A report takes text or an entry, not undefined");
  });
});
