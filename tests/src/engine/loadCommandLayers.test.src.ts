import { expect, test, vi } from "vitest";

import { argument, command, option } from "#declarations";
import { createSourceReader } from "#engine/factories/createSourceReader.ts";
import { loadCommandLayers } from "#engine/operations/loadCommandLayers.ts";

test("keeps every layer that loads beside the first failing one", async () => {
  const declared = option({ name: "declared", type: "boolean" });
  const loaded = option({ name: "loaded", type: "boolean" });

  const declaration = command({
    name: "leaf",
    arguments: [
      argument({
        name: "first",
        choices: () => {
          return Promise.resolve(["a", "b"]);
        },
      }),
      argument({
        name: "second",
        choices: () => {
          return Promise.reject(new Error("unreadable choices"));
        },
      }),
    ],
    options: [
      declared,
      () => {
        return Promise.reject(new Error("unreadable options"));
      },
      () => {
        return Promise.resolve([loaded]);
      },
    ],
    action: vi.fn(),
  });

  if (declaration.kind !== "parsing") {
    throw new TypeError("Expected a parsing command");
  }

  await expect(
    loadCommandLayers(declaration, [], createSourceReader()),
  ).resolves.toEqual({
    options: [declared, loaded],
    arguments: declaration.arguments,
    choices: new Map<unknown, unknown>([
      [declared, undefined],
      [loaded, undefined],
      [declaration.arguments[0], ["a", "b"]],
    ]),
    failure: { error: new Error("unreadable options") },
  });
});
