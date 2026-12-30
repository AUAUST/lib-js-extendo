import { PassThrough } from "node:stream";
import { stripVTControlCharacters } from "node:util";

import { expect, onTestFinished, vi } from "vitest";

import { captureStreams } from "#tests/helpers/captureStreams.ts";
import { stubTerminal } from "#tests/helpers/stubTerminal.ts";

/**
 * Stands a terminal in for the process's streams. `answer` writes each step's
 * keys once its text, sought after the last step's, shows on stderr.
 */
export function stubKeyboard() {
  const streams = captureStreams();
  const setRawMode = vi.fn();
  const input = Object.assign(new PassThrough(), { isTTY: true, setRawMode });

  stubTerminal(100);
  stubTerminal(100, process.stderr);

  const stdin = vi
    .spyOn(process, "stdin", "get")
    .mockReturnValue(input as unknown as typeof process.stdin);

  onTestFinished(() => {
    stdin.mockRestore();
  });

  function readScreen(): string {
    return stripVTControlCharacters(streams.stderr());
  }

  async function answer(
    ...steps: readonly (readonly [shown: string, ...typed: string[]])[]
  ): Promise<void> {
    let seen = 0;

    for (const [shown, ...typed] of steps) {
      await vi.waitFor(
        () => {
          expect(readScreen().slice(seen)).toContain(shown);
        },
        { timeout: 4000 },
      );

      seen = readScreen().length;

      for (const text of typed) {
        input.write(text);
      }
    }
  }

  return {
    input,
    setRawMode,
    readScreen,
    readDrawing: streams.stderr,
    readOutput: streams.stdout,
    answer,
  };
}
