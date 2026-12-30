import { includes } from "@auaust/toolkit/array";
import { hasErrorCode } from "@auaust/toolkit/error";
import { get } from "@auaust/toolkit/object";

function rethrowUnlessClosed(this: unknown, error: unknown): void {
  const isTerminalClosed = (
    hasErrorCode(error, "EIO") && get(this, "isTTY") === true
  );

  if (!hasErrorCode(error, "EPIPE") && !isTerminalClosed) {
    throw error;
  }
}

/**
 * Drops what the run writes to stdout or stderr once its reader closes, so a
 * closed pipe or terminal neither crashes the run nor changes its exit code.
 */
export function dropClosedOutput(): void {
  for (const stream of [process.stdout, process.stderr]) {
    if (!includes(stream.listeners("error"), rethrowUnlessClosed)) {
      stream.on("error", rethrowUnlessClosed);
    }
  }
}
