import { fileURLToPath } from "node:url";

import { expect, test } from "vitest";

import { findContributionViolations } from "@auaust/metalbrain/instructions/check";

test("the instructions contributed agree with their texts and with what they read of metalbrain", async () => {
  await expect(
    findContributionViolations({
      name: "@auaust/extendo",
      root: fileURLToPath(new URL("../../..", import.meta.url)),
      locateExport(_name, path) {
        return path === "agents"
          ? fileURLToPath(import.meta.resolve("#agents/entry.ts"))
          : undefined;
      },
    }),
  ).resolves.toEqual([]);
});
