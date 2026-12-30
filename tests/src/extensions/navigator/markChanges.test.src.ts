import { expect, test } from "vitest";

import { split } from "@auaust/toolkit/string";

import { markChanges } from "#extensions/navigator/utils/markChanges.ts";

test.each([
  ["demo a --loud", "demo a --tone warm --loud", "demo a +--tone +warm --loud"],
  ["demo a --tone warm", "demo a --tone cold", "demo a --tone +cold"],
  ["demo a --tone warm --loud", "demo a --loud", "demo a ---tone -warm --loud"],
  ["demo a", "demo a", "demo a"],
])("marks what turns `%s` into `%s`", (built, next, marked) => {
  expect(
    markChanges(split(built, " "), split(next, " "), {
      kept: (word) => word,
      added: (word) => `+${word}`,
      removed: (word) => `-${word}`,
    }),
  ).toBe(marked);
});
