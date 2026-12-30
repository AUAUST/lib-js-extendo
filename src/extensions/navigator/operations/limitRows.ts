import type { WriteStream } from "node:tty";

import { split } from "@auaust/toolkit/string";

/**
 * The lines a list draws around its message and rows, its error included.
 */
const surroundingLines = 6;

/**
 * How many rows a list may show under `message` with all of it on screen: the
 * prompt library counts a message as one line.
 */
export function limitRows(message: string, output: WriteStream): number {
  return (output.rows || 20) - surroundingLines - split(message, "\n").length;
}
