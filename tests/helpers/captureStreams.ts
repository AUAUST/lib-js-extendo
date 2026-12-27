import { onTestFinished, vi } from "vitest";

import { join, map } from "@auaust/toolkit/array";

function captureStream(stream: NodeJS.WriteStream): () => string {
  const write = vi
    .spyOn(stream, "write")
    .mockClear()
    .mockImplementation(() => true);

  onTestFinished(() => {
    write.mockRestore();
  });

  return () => {
    return join(
      map(write.mock.calls, ([chunk]) => String(chunk)),
      "",
    );
  };
}

export function captureStreams() {
  return {
    stdout: captureStream(process.stdout),
    stderr: captureStream(process.stderr),
  };
}
