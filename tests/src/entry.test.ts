import { describe, expect, it } from "vitest";

describe("@auaust/extendo", () => {
  it("loads through its package name", async () => {
    await expect(import("@auaust/extendo")).resolves.toBeDefined();
  });
});
