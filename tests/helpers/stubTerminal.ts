import { onTestFinished } from "vitest";

export function stubTerminal(
  columns: number,
  stream: NodeJS.WriteStream = process.stdout,
): void {
  const { isTTY, columns: before } = stream;

  Object.assign(stream, { isTTY: true, columns });

  onTestFinished(() => {
    Object.assign(stream, { isTTY, columns: before });
  });
}
