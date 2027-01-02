import { styleText } from "node:util";

import { afterEach, describe, expect, test, vi } from "vitest";

import { command, option, program, runProgram } from "@auaust/extendo";
import { helpNotes } from "@auaust/extendo/help";
import { scenarioOutput } from "@auaust/extendo/scenarios";
import { noop } from "@auaust/toolkit";
import { join, map } from "@auaust/toolkit/array";
import { awaitAll } from "@auaust/toolkit/async";

import { keys } from "#tests/fixtures/keys.ts";
import { forbidStyles } from "#tests/helpers/forbidStyles.ts";
import { forgetPackageManager } from "#tests/helpers/forgetPackageManager.ts";
import { stubKeyboard } from "#tests/helpers/stubKeyboard.ts";

const { enter, escape, down, end } = keys;

const plumbing = helpNotes({ plumbing: true });

afterEach(() => {
  vi.unstubAllEnvs();
});

function runForms(args: readonly string[]): Promise<void> {
  const forms = program({
    root: command({
      name: "demo",
      subcommands: [
        command({
          name: "pack",
          options: [
            option({
              name: "only",
              type: "string",
              multiple: true,
              choices: ["a", "b"],
            }),
            option({
              name: "tone",
              type: "string",
              choices: ["warm", "cold"],
            }),
            option({
              name: "tag",
              type: "string",
              multiple: true,
            }),
          ],
          action: noop,
        }),
        command({
          name: "tools",
          subcommands: [
            command({ name: "build", action: noop }),
            command({
              name: "dump",
              annotations: [plumbing],
              action: noop,
            }),
          ],
        }),
      ],
    }),
  });

  return runProgram(forms, {
    argv: ["node", "demo", ...args],
    output: scenarioOutput({ detectors: [() => "human"] }),
  });
}

describe("navigator forms", () => {
  test("counts ticked choices as built, and adds the flag of an option to fill in", async () => {
    forgetPackageManager();

    const { answer } = stubKeyboard();

    await awaitAll([
      runForms([]),
      answer(
        ["choose a command", enter],
        ["optional value", "only"],
        ["demo pack --only\n", enter],
        ["demo pack --only a\n", "\t", down],
        ["demo pack --only a --only b\n", end],
      ),
    ]);
  });

  test("shows the line without a value given once (none) is highlighted", async () => {
    forgetPackageManager();
    forbidStyles();

    const { answer } = stubKeyboard();

    await awaitAll([
      runForms([]),
      answer(
        ["choose a command", enter],
        ["optional value", "tone", enter],
        ["demo pack --tone warm\n", enter],
        ["optional value", "tone", enter],
        ["(none)", down],
        ["demo pack --tone cold\n", down],
        ["demo pack\n", end],
      ),
    ]);
  });

  test("counts the values typed before as built, and the one being typed as added", async () => {
    forgetPackageManager();

    const { answer, readDrawing } = stubKeyboard();

    await awaitAll([
      runForms([]),
      answer(
        ["choose a command", enter],
        ["optional value", "tag", enter],
        ["Value 1", "one"],
        ["demo pack --tag one\n", enter],
        ["Value 2", "two"],
        ["demo pack --tag one --tag two\n", end],
      ),
    ]);

    const kept = (word: string) => styleText("dim", word);
    const added = (word: string) => styleText(["bold", "cyan"], word);

    expect(readDrawing()).toContain(
      join(
        [
          ...map(["demo", "pack", "--tag", "one"], kept),
          ...map(["--tag", "two"], added),
        ],
        " ",
      ),
    );
  });

  test("keeps a value typed before when stepping back to it", async () => {
    forgetPackageManager();
    forbidStyles();

    const { answer } = stubKeyboard();

    await awaitAll([
      runForms([]),
      answer(
        ["choose a command", enter],
        ["optional value", "tag", enter],
        ["Value 1", "one", enter],
        ["Value 2", escape],
        ["demo pack --tag one\n", end],
      ),
    ]);
  });

  test("leaves the line as it is on the way back from the plumbing commands", async () => {
    forgetPackageManager();
    forbidStyles();

    const { answer } = stubKeyboard();

    await awaitAll([
      runForms(["tools"]),
      answer(
        ["demo tools build\n", down],
        ["demo tools\n", enter],
        ["demo tools dump\n", down],
        ["demo tools\n", end],
      ),
    ]);
  });
});
