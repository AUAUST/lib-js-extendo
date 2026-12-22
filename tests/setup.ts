import { afterEach, beforeEach, vi } from "vitest";

const unexpectedStderr: string[] = [];

beforeEach(() => {
  unexpectedStderr.length = 0;
  process.exitCode = undefined;

  vi.spyOn(process.stderr, "write").mockImplementation((chunk) => {
    unexpectedStderr.push(String(chunk));

    return true;
  });
});

afterEach(() => {
  if (unexpectedStderr.length > 0) {
    throw new Error(`Unexpected stderr output:\n${unexpectedStderr.join("")}`);
  }
});
