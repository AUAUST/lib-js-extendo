import type { StdioOptions } from "node:child_process";

import { isString } from "@auaust/toolkit";

/**
 * Whether `stdio` gives the program a stdin its caller writes to.
 */
export function isStdinPiped(stdio: StdioOptions): boolean {
  const stdin = isString(stdio) ? stdio : (stdio[0] ?? "pipe");

  return stdin === "pipe" || stdin === "overlapped";
}
