import { WriteStream } from "node:tty";

import { onTestFinished, vi } from "vitest";

export function forbidStyles() {
  vi.stubEnv("NO_COLOR", "1");
  vi.stubEnv("FORCE_COLOR", undefined);

  Object.assign(process.stderr, {
    getColorDepth: WriteStream.prototype.getColorDepth,
  });

  onTestFinished(() => {
    Reflect.deleteProperty(process.stderr, "getColorDepth");
  });
}
