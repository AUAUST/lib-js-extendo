import { expect, test } from "vitest";

import { isOlderVersion } from "#launch/utils/isOlderVersion.ts";

test.each([
  ["0.3.9", "0.3.10"],
  ["0.9.0", "0.10.0"],
  ["0.4.0-beta.2", "0.4.0"],
  ["0.4.0-beta.2", "0.4.0-beta.10"],
  ["0.3.0", "0.4.0-beta.1"],
  ["0.4.0-1", "0.4.0-beta"],
  ["0.4.0-beta", "0.4.0-beta.1"],
  ["0.4.0-alpha", "0.4.0-beta"],
])("%s precedes %s, never the reverse", (older, newer) => {
  expect(isOlderVersion(older, newer)).toBe(true);
  expect(isOlderVersion(newer, older)).toBe(false);
});

test("versions apart by build metadata alone precede neither", () => {
  expect(isOlderVersion("1.0.0+a", "1.0.0+b")).toBe(false);
  expect(isOlderVersion("1.0.0+b", "1.0.0+a")).toBe(false);
});
