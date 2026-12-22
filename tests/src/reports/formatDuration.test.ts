import { expect, test } from "vitest";

import { formatDuration } from "@auaust/extendo/reports";

test.each([
  [999.4, "999ms"],
  [999.5, "1.00s"],
  [59_990, "59.99s"],
  [59_996, "1m00s"],
  [64_000, "1m04s"],
  [119_700, "2m00s"],
  [3_725_000, "62m05s"],
])("formats %d milliseconds as %s", (milliseconds, expected) => {
  expect(formatDuration(milliseconds)).toBe(expected);
});
