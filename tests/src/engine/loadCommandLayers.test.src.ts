import { expect, test, vi } from "vitest";

import { toPromise } from "@auaust/toolkit/async";

import { argument, command, option } from "#declarations";
import { createSourceReader } from "#engine/factories/createSourceReader.ts";
import { loadCommandLayers } from "#engine/operations/loadCommandLayers.ts";

test("keeps every layer that loads beside the failing ones", async () => {
  const declared = option({ name: "declared", type: "boolean" });
  const loaded = option({ name: "loaded", type: "boolean" });

  const declaration = command({
    name: "leaf",
    arguments: [
      argument({
        name: "first",
        choices: () => {
          return toPromise(["a", "b"]);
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
        return toPromise([loaded]);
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
    failures: [
      new Error("unreadable options"),
      new Error("unreadable choices"),
    ],
    holdsEveryOption: false,
  });
});
