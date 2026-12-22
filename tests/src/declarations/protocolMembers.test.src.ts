import { expectTypeOf, test } from "vitest";

import type { ProgramInspector, Run, RunContext } from "#declarations";
import type { LaterEntry, ReportEntry } from "#entries";
import type {
  ExecutableAnswer,
  ExecutableCall,
  ExecutableOptions,
} from "#executables";
import type { Reporter } from "#reports";

type FirstKind =
  | "line"
  | "title"
  | "list"
  | "table"
  | "tree"
  | "stack"
  | "data"
  | "completion";

test("a member added since 0.1.0 is optional", () => {
  expectTypeOf<
    Pick<RunContext, "signal" | "reporter" | "run">
  >().toExtend<RunContext>();

  expectTypeOf<
    Pick<Run, "reporter" | "program" | "enableDebug" | "read">
  >().toExtend<Run>();

  expectTypeOf<
    Pick<Reporter, "error" | "warn" | "info" | "log" | "debug" | "complete">
  >().toExtend<Reporter>();

  expectTypeOf<
    Pick<
      ProgramInspector,
      | "root"
      | "options"
      | "values"
      | "find"
      | "list"
      | "remark"
      | "reject"
      | "loadDeclarations"
      | "loadChoices"
      | "load"
    >
  >().toExtend<ProgramInspector>();

  expectTypeOf<
    Pick<ExecutableCall, "command" | "args" | "options">
  >().toExtend<ExecutableCall>();

  expectTypeOf<Partial<ExecutableOptions>>().toEqualTypeOf<ExecutableOptions>();

  expectTypeOf<Partial<ExecutableAnswer>>().toEqualTypeOf<ExecutableAnswer>();
});

test("an entry kind added since 0.1.0 holds the text older copies print", () => {
  expectTypeOf<ReportEntry>().toExtend<
    LaterEntry | { readonly kind: FirstKind }
  >();
});
