import { createJiti } from "jiti";
import { describe, expect, test } from "vitest";

import { loadLazy } from "#core/utils/loadLazy.ts";

describe("loadLazy", () => {
  test("resolves a module to its only export", async () => {
    const loaded = await loadLazy<() => string>({
      load() {
        return import("#tests/fixtures/modules/namedExport.ts");
      },
    });

    expect(loaded()).toBe("named");
  });

  test("resolves a module to its default export", async () => {
    const loaded = await loadLazy<() => string>({
      load() {
        return import("#tests/fixtures/modules/defaultExport.ts");
      },
    });

    expect(loaded()).toBe("default");
  });

  test("resolves a module jiti imports to its only export", async () => {
    const jiti = createJiti(import.meta.url);

    const loaded = await loadLazy<() => string>({
      load() {
        return jiti.import(
          new URL("../../fixtures/modules/namedExport.ts", import.meta.url)
            .pathname,
        );
      },
    });

    expect(loaded()).toBe("named");
  });

  test("returns a plain single-key object unchanged", async () => {
    const value = { only: 1 };

    await expect(loadLazy({ load: () => value })).resolves.toBe(value);
  });

  test("throws on a module with several exports", async () => {
    await expect(
      loadLazy<number>({
        load() {
          return import("#tests/fixtures/modules/twoExports.ts");
        },
      }),
    ).rejects.toThrow(
      new TypeError(
        "A lazy loader must load a module with a default export or exactly one export; it exports first, second",
      ),
    );
  });
});
