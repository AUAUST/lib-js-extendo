import { expect, test } from "vitest";

import { repeat } from "@auaust/toolkit/string";

import { labelRow } from "#extensions/navigator/utils/labelRow.ts";
import { measureColumns } from "#reports";

test("a row naming wide characters keeps within its columns", () => {
  const label = labelRow("--name = 日本語日本語", repeat("words ", 20), {
    columns: 40,
  });

  expect(measureColumns(label)).toBeLessThanOrEqual(40);
  expect(label).toContain("words");
});
