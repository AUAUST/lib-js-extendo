import { onTestFinished } from "vitest";

export function stubTerminal(columns: number): void {
  const { isTTY, columns: before } = process.stdout;

  Object.assign(process.stdout, { isTTY: true, columns });

  onTestFinished(() => {
    Object.assign(process.stdout, { isTTY, columns: before });
  });
}
