import { createJiti } from "jiti";
import { describe, expect, test } from "vitest";

import { loadLazy } from "#engine/utils/loadLazy.ts";

const jiti = createJiti(import.meta.url);

function importThroughJiti(name: string): Promise<unknown> {
  return jiti.import(
    new URL(`../../fixtures/modules/${name}.ts`, import.meta.url).pathname,
  );
}

describe("loadLazy", () => {
  test("resolves a module to its default export", async () => {
    const loaded = await loadLazy<() => string>(() => {
      return import("#tests/fixtures/modules/defaultExport.ts");
    });

    expect(loaded()).toBe("default");
  });

  test("resolves a module jiti imports to its default export", async () => {
    const loaded = await loadLazy(importThroughJiti, "defaultExport");

    expect(loaded).toBeTypeOf("function");
  });

  test("returns a plain single-key object unchanged", async () => {
    const value = { only: 1 };

    await expect(loadLazy(value)).resolves.toBe(value);
  });

  test("calls a function with the parameters given", async () => {
    await expect(
      loadLazy((first: number, second: number) => first - second, 3, 1),
    ).resolves.toBe(2);
  });

  test.each([
    [
      "one other export",
      () => {
        return import("#tests/fixtures/modules/namedExport.ts");
      },
      "namedExport",
    ],
    [
      "several other exports",
      () => {
        return import("#tests/fixtures/modules/twoExports.ts");
      },
      "first, second",
    ],
    [
      "one other export, imported by jiti",
      () => importThroughJiti("namedExport"),
      "namedExport",
    ],
  ])(
    "rejects a module without a default export, with %s",
    async (_case, load, names) => {
      await expect(loadLazy<unknown>(load)).rejects.toThrow(
        new TypeError(
          `A lazily loaded module exporting ${names} has no default export: export its value as default, or select the export by name in the loader, as in \`const { name } = await import("…"); return name;\``,
        ),
      );
    },
  );
});
