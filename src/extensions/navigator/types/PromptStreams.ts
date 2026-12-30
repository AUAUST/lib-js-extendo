import type { ReadStream, WriteStream } from "node:tty";

/**
 * Where a prompt reads and draws, and what closes it.
 */
export interface PromptStreams {
  readonly input: ReadStream;
  readonly output: WriteStream;
  readonly signal: AbortSignal;
}
