import { AsyncLocalStorage } from "node:async_hooks";

import { isFunction, isString } from "@auaust/toolkit";

import type { ProcessCapture } from "#testing/types";

type Write = NodeJS.WriteStream["write"];

const captures = new AsyncLocalStorage<ProcessCapture>();

let running = 0;

let release: (() => void) | undefined;

function decode(chunk: string | Uint8Array): string {
  return isString(chunk) ? chunk : Buffer.from(chunk).toString();
}

/** @effectful */
function routeWrites(stream: NodeJS.WriteStream): () => void {
  const own = Object.getOwnPropertyDescriptor(stream, "write");
  const original = stream.write;

  function write(...parameters: Parameters<Write>): boolean {
    const capture = captures.getStore();

    if (capture === undefined) {
      return Reflect.apply(original, stream, parameters);
    }

    const [chunk, ...rest] = parameters;
    const written: unknown = rest.find((parameter) => isFunction(parameter));

    capture.write(decode(chunk));

    if (isFunction(written)) {
      queueMicrotask(() => {
        written();
      });
    }

    return true;
  }

  stream.write = write as Write;

  return () => {
    if (stream.write !== write) {
      return;
    }

    if (own === undefined) {
      Reflect.deleteProperty(stream, "write");
    } else {
      Object.defineProperty(stream, "write", own);
    }
  };
}

// @debt code importing `process` from `node:process` still sets the test process's exit code: Node lets no one redefine that property, so only the global is replaced
/** @effectful */
function routeExitCode(): () => void {
  const original = process;

  const routed = new Proxy(original, {
    get(target, key): unknown {
      const capture = key === "exitCode" ? captures.getStore() : undefined;

      return capture === undefined
        ? Reflect.get(target, key)
        : capture.exitCode;
    },
    set(target, key, value: ProcessCapture["exitCode"]) {
      const capture = key === "exitCode" ? captures.getStore() : undefined;

      if (capture === undefined) {
        return Reflect.set(target, key, value);
      }

      capture.exitCode = value;

      return true;
    },
  });

  globalThis.process = routed;

  return () => {
    if (globalThis.process === routed) {
      globalThis.process = original;
    }
  };
}

function route(): () => void {
  const releases = [
    routeWrites(process.stdout),
    routeWrites(process.stderr),
    routeExitCode(),
  ];

  return () => {
    for (const each of releases) {
      each();
    }
  };
}

/**
 * Stands captures in for the process's exit code and output, each within its own
 * run however many overlap, and only while one runs.
 */
export const processCaptures = {
  /**
   * Runs `callback` with `capture` receiving the exit code it sets and
   * what it writes.
   */
  async run(
    capture: ProcessCapture,
    callback: () => Promise<void>,
  ): Promise<void> {
    running += 1;
    release ??= route();

    try {
      await captures.run(capture, callback);
    } finally {
      running -= 1;

      if (running === 0) {
        release();
        release = undefined;
      }
    }
  },
};
