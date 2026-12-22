import { get } from "@auaust/toolkit/object";

function rethrowUnlessClosed(error: unknown): void {
  if (get(error, "code") !== "EPIPE") {
    throw error;
  }
}

/**
 * Drops what the run writes to a stream once its reader closes, so a closed pipe
 * neither crashes the run nor changes its exit code.
 */
export function dropClosedOutput(stream: NodeJS.WritableStream): void {
  if (!stream.listeners("error").includes(rethrowUnlessClosed)) {
    stream.on("error", rethrowUnlessClosed);
  }
}
