import { describe, expect, test } from "vitest";

import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";
import { collectNotices } from "#tooling/notices";

function manifest(name: string): string {
  return JSON.stringify({ name, version: "1.0.0" });
}

describe("collectNotices", () => {
  test("states once each bundled package holding a module, but AUAUST's", () => {
    const { resolve } = createTemporaryProject({
      "zed/package.json": manifest("zed"),
      "zed/license": "Zed's terms\n",
      "zed/dist/package.json": JSON.stringify({ type: "module" }),
      "abc/package.json": manifest("@scope/abc"),
      "abc/LICENSE.md": "Abc's terms\n",
      "own/package.json": manifest("@auaust/own"),
    });

    const notices = collectNotices([
      "\0virtual",
      resolve("zed/dist/one.mjs"),
      resolve("zed/dist/two.mjs"),
      resolve("own/index.mjs"),
      resolve("abc/index.mjs"),
    ]);

    expect(notices).toMatch(
      /@scope\/abc@1\.0\.0\n\nAbc's terms\n[^z]*zed@1\.0\.0\n\nZed's terms\n$/u,
    );

    expect(notices).not.toContain("@auaust/");
  });

  test("fails on a bundled package without a license file", () => {
    const { resolve } = createTemporaryProject({
      "bare/package.json": manifest("bare"),
      "bare/index.mjs": "",
    });

    expect(() => collectNotices([resolve("bare/index.mjs")])).toThrow(
      "bare@1.0.0 has no license file",
    );
  });
});
