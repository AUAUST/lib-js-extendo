import { get } from "@auaust/toolkit/object";

function rethrowUnlessClosed(this: unknown, error: unknown): void {
  const code = get(error, "code");
  const isTerminalClosed = code === "EIO" && get(this, "isTTY") === true;

  if (code !== "EPIPE" && !isTerminalClosed) {
    throw error;
  }
}

/**
 * Drops what the run writes to a stream once its reader closes, so a closed pipe
 * or terminal neither crashes the run nor changes its exit code.
 */
export function dropClosedOutput(stream: NodeJS.WritableStream): void {
  if (!stream.listeners("error").includes(rethrowUnlessClosed)) {
    stream.on("error", rethrowUnlessClosed);
  }
}
