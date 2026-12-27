import { expect, expectTypeOf, it } from "vitest";

import * as main from "@auaust/extendo";
import * as engine from "@auaust/extendo/engine";
import { filter } from "@auaust/toolkit/array";
import { keys } from "@auaust/toolkit/object";

it("shares only the name of runProgram with the engine, filling in its output", () => {
  const shared = filter(keys(main), (name) => name in engine);

  expect(shared).toStrictEqual(["runProgram"]);
  expect(main.runProgram).not.toBe(engine.runProgram);

  expectTypeOf<main.ProgramRunSettings>().toEqualTypeOf<
    NonNullable<Parameters<typeof main.runProgram>[1]>
  >();
});
