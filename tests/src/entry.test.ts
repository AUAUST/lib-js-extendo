import { expect, it } from "vitest";

import * as main from "@auaust/extendo";
import * as core from "@auaust/extendo/core";
import { keys } from "@auaust/toolkit/object";

it("offers the core with default output and extensions", () => {
  expect(keys(main).toSorted()).toStrictEqual(
    [...keys(core), "defaultExtensions"].toSorted(),
  );

  expect(main.runProgram).not.toBe(core.runProgram);
});
