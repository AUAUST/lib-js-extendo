import { onTestFinished, vi } from "vitest";

function captureStream(stream: NodeJS.WriteStream): () => string {
  const write = vi
    .spyOn(stream, "write")
    .mockClear()
    .mockImplementation(() => true);

  onTestFinished(() => {
    write.mockRestore();
  });

  return () => write.mock.calls.map(([chunk]) => String(chunk)).join("");
}

export function captureStreams() {
  return {
    stdout: captureStream(process.stdout),
    stderr: captureStream(process.stderr),
  };
}
