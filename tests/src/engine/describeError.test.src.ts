import { describe, expect, test } from "vitest";

import { describeError } from "#engine/operations/describeError.ts";

describe("describeError", () => {
  test("states the errors an unnamed failure gathers, else its name", () => {
    const refused = new AggregateError([
      new Error("refused ::1"),
      new Error("refused 127.0.0.1"),
    ]);

    expect(
      describeError(new TypeError("fetch failed", { cause: refused })),
    ).toBe("fetch failed\nCaused by: refused ::1; refused 127.0.0.1");

    expect(describeError(new RangeError())).toBe("RangeError");
  });

  test("inspects a plain-object cause", () => {
    const cause = {
      code: "missing_record",
      path: { entity: ["article"] },
    };

    expect(describeError(new Error("outer", { cause }))).toBe(
      "outer\nCaused by: { code: 'missing_record', path: { entity: [ 'article' ] } }",
    );
  });

  test("leaves out a cause its describer answers null for, keeping the causes below it", () => {
    const skipped = new Error("skipped", { cause: new Error("root") });

    expect(
      describeError(new Error("outer", { cause: skipped }), (failure) => {
        return failure === skipped ? null : undefined;
      }),
    ).toBe("outer\nCaused by: root");
  });

  test("keeps a thrown string as it is", () => {
    expect(describeError("failed")).toBe("failed");
  });

  test("inspects a thrown cyclic value", () => {
    const value: Record<string, unknown> = {};

    value.self = value;

    expect(describeError(value)).toBe("<ref *1> { self: [Circular *1] }");
  });
});
