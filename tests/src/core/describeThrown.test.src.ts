import { expect, test } from "vitest";

import { describeThrown } from "#core/utils/describeThrown.ts";

test("reports an error by its message", () => {
  expect(describeThrown(new TypeError("bad input"))).toBe("bad input");
});

test("shows the fields of a thrown plain object", () => {
  expect(describeThrown({ code: "ENOENT", path: "a.json" })).toBe(
    '{ code: "ENOENT", path: "a.json" }',
  );
});
