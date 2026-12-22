import { expect, test, vi } from "vitest";

import { createExecutable } from "@auaust/extendo/executables";
import { fakeExecutables } from "@auaust/extendo/testing";

vi.resetModules();

const second = await import("@auaust/extendo/executables");

const missing = createExecutable("extendo-missing", { args: ["first"] });

test("answers for a program without starting it, given its whole call", async () => {
  const respond = vi.fn(() => {
    return { stdout: "answered" };
  });

  const result = await fakeExecutables(respond, () => {
    return missing(["second"], { input: "text" });
  });

  expect(result).toStrictEqual({
    exitCode: 0,
    stdout: "answered",
    stderr: "",
  });

  expect(respond).toHaveBeenCalledExactlyOnceWith({
    command: "extendo-missing",
    args: ["first", "second"],
    options: { input: "text" },
  });
});

const unstarted = new Error("spawn ENOENT");

test.each([
  {
    answer: {
      exitCode: 2,
      stderr: "bad",
    },
    expected: {
      reason: "exited",
      exitCode: 2,
      stderr: "bad",
    },
  },
  {
    answer: { signal: "SIGTERM" },
    expected: { reason: "killed", signal: "SIGTERM" },
  },
  {
    answer: { unstarted },
    expected: { reason: "unstarted", cause: unstarted },
  },
] as const)(
  "fails the caller as $expected.reason",
  async ({ answer, expected }) => {
    await expect(
      fakeExecutables(
        () => answer,
        () => missing(),
      ),
    ).rejects.toMatchObject({ name: "ExecutableError", ...expected });
  },
);

test("accepts the exit codes the caller does", async () => {
  await expect(
    fakeExecutables(
      () => {
        return { exitCode: 1 };
      },
      () => missing([], { passing: [0, 1] }),
    ),
  ).resolves.toMatchObject({ exitCode: 1 });
});

test("rejects with the reason of an abort during an answer", async () => {
  const controller = new AbortController();
  const reason = new Error("stopped");

  await expect(
    fakeExecutables(
      () => {
        controller.abort(reason);

        return { signal: "SIGTERM" };
      },
      () => missing([], { signal: controller.signal }),
    ),
  ).rejects.toBe(reason);
});

test("fails on a program left without an answer, even when its caller hides it", async () => {
  await expect(
    fakeExecutables(
      () => {},
      () => missing().catch(() => "hidden"),
    ),
  ).rejects.toThrow("No answer given for extendo-missing first");
});

test("answers for a program another copy of the library runs", async () => {
  expect(second.createExecutable).not.toBe(createExecutable);

  await expect(
    fakeExecutables(
      () => {
        return { stdout: "answered" };
      },
      () => second.createExecutable("extendo-missing")(),
    ),
  ).resolves.toMatchObject({ stdout: "answered" });
});

test("answers only within its own run", async () => {
  const [one, other] = await Promise.all([
    fakeExecutables(
      () => {
        return { stdout: "one" };
      },
      () => missing(),
    ),
    fakeExecutables(
      () => {
        return { stdout: "other" };
      },
      () => missing(),
    ),
  ]);

  expect([one.stdout, other.stdout]).toEqual(["one", "other"]);

  await expect(missing()).rejects.toMatchObject({ reason: "unstarted" });
});
