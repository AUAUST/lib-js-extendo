import { text } from "node:stream/consumers";

import { describe, expect, test, vi } from "vitest";

import {
  createExecutable,
  type ExecutableCall,
} from "@auaust/extendo/executables";
import { fakeExecutables } from "@auaust/extendo/testing";
import { repeat } from "@auaust/toolkit/string";

const node = createExecutable(process.execPath, { args: ["-e"] });

const readStdin = "process.stdin.pipe(process.stdout)";

const stayAlive = "setInterval(() => {}, 1000)";

const announceStart = `process.stdout.write("started"); ${stayAlive}`;

function started(child: { stdout: NodeJS.ReadableStream | null }) {
  return new Promise<void>((resolve) => {
    child.stdout?.once("data", () => {
      resolve();
    });
  });
}

describe("createExecutable", () => {
  test("resolves to the exit code and raw output of a call's arguments", async () => {
    const result = await node([
      "console.log(process.argv[1]); console.error('é')",
      "a b",
    ]);

    expect(result).toStrictEqual({
      exitCode: 0,
      stdout: "a b\n",
      stderr: "é\n",
    });
  });

  test("writes input to stdin, which is empty without any", async () => {
    await expect(node([readStdin], { input: "text" })).resolves.toMatchObject({
      stdout: "text",
    });

    await expect(node([readStdin])).resolves.toMatchObject({ stdout: "" });

    await expect(node([readStdin], { stdio: "pipe" })).resolves.toMatchObject({
      stdout: "",
    });
  });

  test("lets a program leave its input unread", async () => {
    const input = repeat("x", 1_000_000);

    await expect(node(["process.exit(0)"], { input })).resolves.toMatchObject({
      exitCode: 0,
    });
  });

  test("refuses input that stdio gives no way to write", async () => {
    await expect(
      node([readStdin], { input: "text", stdio: "inherit" }),
    ).rejects.toThrow("its stdin is not piped");
  });

  test("replaces the environment and each default option", async () => {
    const printer = createExecutable(process.execPath, {
      args: ["-p", "[process.env.FIRST, process.env.SECOND].join()"],
      env: { FIRST: "1" },
    });

    await expect(printer()).resolves.toMatchObject({ stdout: "1,\n" });

    await expect(
      printer([], {
        env: { SECOND: "2" },
      }),
    ).resolves.toMatchObject({
      stdout: ",2\n",
    });
  });

  test("keeps the default of each option given as undefined", async () => {
    const defaults = {
      cwd: "/",
      env: { FIRST: "1" },
      signal: new AbortController().signal,
      input: "text",
      stdio: "pipe",
      passing: [3],
      async attach() {},
    } as const;

    const respond = vi.fn((_call: ExecutableCall) => {
      return { exitCode: 3 };
    });

    await fakeExecutables(respond, () => {
      return createExecutable("extendo-missing", {
        args: undefined,
        ...defaults,
      })([], {
        cwd: undefined,
        env: undefined,
        signal: undefined,
        input: undefined,
        stdio: undefined,
        passing: undefined,
        attach: undefined,
      });
    });

    expect(respond.mock.lastCall).toStrictEqual([
      {
        command: "extendo-missing",
        args: [],
        options: defaults,
      },
    ]);
  });

  test("throws on an exit code outside those passing, holding both outputs", async () => {
    const script = "console.log('out'); console.error('bad'); process.exitCode = 3";

    await expect(node([script])).rejects.toMatchObject({
      name: "ExecutableError",
      message: `${process.execPath} -e ${script} exited with code 3: bad`,
      reason: "exited",
      command: process.execPath,
      args: ["-e", script],
      exitCode: 3,
      signal: undefined,
      stdout: "out\n",
      stderr: "bad\n",
    });

    await expect(
      node(["process.exitCode = 0"], { passing: [1] }),
    ).rejects.toMatchObject({ exitCode: 0 });
  });

  test.each([[[0, 3]], ["any"]] as const)(
    "resolves to exit code 3 with %j passing",
    async (passing) => {
      await expect(
        node(["process.exitCode = 3"], { passing }),
      ).resolves.toMatchObject({ exitCode: 3 });
    },
  );

  test("throws when a signal kills the program, whatever codes pass", async () => {
    await expect(
      node(["process.kill(process.pid, 'SIGKILL')"], { passing: "any" }),
    ).rejects.toMatchObject({
      reason: "killed",
      exitCode: undefined,
      signal: "SIGKILL",
    });
  });

  test.each([
    {
      failure: "a missing program",
      args: [],
      code: "ENOENT",
    },
    {
      failure: "arguments no process takes",
      args: ["\0"],
      code: "ERR_INVALID_ARG_VALUE",
    },
  ])("throws as unstarted on $failure", async ({ args, code }) => {
    await expect(
      createExecutable("extendo-missing")(args, { passing: "any" }),
    ).rejects.toMatchObject({
      reason: "unstarted",
      cause: { code },
    });
  });

  test("names a working directory that is none, not the program", async () => {
    for (const cwd of ["/extendo-missing", process.execPath]) {
      await expect(node(["0"], { cwd })).rejects.toMatchObject({
        reason: "unstarted",
        cause: { message: `The working directory ${cwd} is no directory` },
      });
    }
  });

  test("rejects with an abort's reason once the program has closed", async () => {
    const controller = new AbortController();
    const reason = new Error("stopped");

    let closed = false;

    const running = node(
      [`process.on("SIGTERM", () => process.exit(0)); ${announceStart}`],
      {
        signal: controller.signal,
        async attach(child) {
          child.once("close", () => {
            closed = true;
          });

          await started(child);

          controller.abort(reason);
        },
      },
    );

    await expect(running).rejects.toBe(reason);

    expect(closed).toBe(true);

    await expect(node([stayAlive], { signal: controller.signal })).rejects.toBe(
      reason,
    );
  });

  test("rejects with the reason of an abort while attach outlasts the program", async () => {
    const controller = new AbortController();
    const reason = new Error("stopped");

    await expect(
      node([""], {
        signal: controller.signal,
        attach(child) {
          child.once("close", () => {
            setImmediate(() => {
              controller.abort(reason);
            });
          });

          return new Promise(() => {});
        },
      }),
    ).rejects.toBe(reason);
  });

  test("waits for what attach does with the program, capturing its output too", async () => {
    let read = "";

    const result = await node([readStdin], {
      stdio: "pipe",
      async attach({ stdin, stdout }) {
        stdin?.end("live");
        read = stdout === null ? "" : await text(stdout);
      },
    });

    expect(read).toBe("live");
    expect(result.stdout).toBe("live");
  });

  test("kills the program when attach fails, throwing that failure", async () => {
    const failure = new Error("bad event");

    let killed: NodeJS.Signals | null = null;

    await expect(
      node([announceStart], {
        async attach(child) {
          child.once("close", (_code, signal) => {
            killed = signal;
          });

          await started(child);

          throw failure;
        },
      }),
    ).rejects.toBe(failure);

    expect(killed).toBe("SIGTERM");
  });

  test("throws a failed program's error while attach still waits", async () => {
    await expect(
      node(["process.exitCode = 2"], {
        attach: () => {
          return new Promise(() => {});
        },
      }),
    ).rejects.toMatchObject({ exitCode: 2 });
  });
});
