export { toOptionKey } from "#declarations";
export { checkDeclarations } from "#engine/operations/checkDeclarations.ts";
export { describeFailures } from "#engine/operations/describeFailures.ts";
export { isDebugEnvironment } from "#engine/operations/isDebugEnvironment.ts";
export { reportCommandError } from "#engine/operations/reportCommandError.ts";

export { resolveInvocation } from "#engine/operations/resolveInvocation.ts";
export { runProgram } from "#engine/operations/runProgram.ts";
export { describeArgumentUsage } from "#engine/utils/describeArgumentUsage.ts";
export { describeCommandUsage } from "#engine/utils/describeCommandUsage.ts";
export { describeOptionFlags } from "#engine/utils/describeOptionFlags.ts";

export { toDebugVariable } from "#engine/utils/toDebugVariable.ts";

export type {
  HandOver,
  ProgramCheck,
  ReachedCommand,
  ResolutionSettings,
  RunFailure,
  RunSettings,
} from "#engine/types";
