import { describe, expect, test } from "vitest";

import { describeError } from "#core/utils/describeError.ts";

describe("describeError", () => {
  test("inspects a plain-object cause", () => {
    const cause = {
      code: "missing_record",
      path: { entity: ["article"] },
    };

    expect(describeError(new Error("outer", { cause }))).toBe(
      'outer\nCaused by: { code: "missing_record", path: { entity: ["article"] } }',
    );
  });

  test("keeps a thrown string as it is", () => {
    expect(describeError("failed")).toBe("failed");
  });

  test("inspects a thrown cyclic value", () => {
    const value: Record<string, unknown> = {};

    value.self = value;

    expect(describeError(value)).toBe("{ self: [Circular] }");
  });
});
