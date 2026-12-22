// @barrel declarers
export { annotation } from "#core/declarers/annotation.ts";
export { argument } from "#core/declarers/argument.ts";
export { command } from "#core/declarers/command.ts";
export { commandMount } from "#core/declarers/commandMount.ts";
export { commandSource } from "#core/declarers/commandSource.ts";
export { extension } from "#core/declarers/extension.ts";
export { forwardingCommand } from "#core/declarers/forwardingCommand.ts";
export { option } from "#core/declarers/option.ts";
export { program } from "#core/declarers/program.ts";
// @end

export { findRunContext } from "#core/operations/findRunContext.ts";
export { getRunContext } from "#core/operations/getRunContext.ts";
export { isDebugEnvironment } from "#core/operations/isDebugEnvironment.ts";
export { reportCommandError } from "#core/operations/reportCommandError.ts";
export { resolveInvocation } from "#core/operations/resolveInvocation.ts";
export { runProgram } from "#core/operations/runProgram.ts";

export { describeArgumentUsage } from "#core/utils/describeArgumentUsage.ts";
export { describeCommandUsage } from "#core/utils/describeCommandUsage.ts";
export { describeFailures } from "#core/utils/describeFailures.ts";
export { describeOptionFlags } from "#core/utils/describeOptionFlags.ts";
export { toDebugVariable } from "#core/utils/toDebugVariable.ts";
export { toOptionKey } from "#core/utils/toOptionKey.ts";

// @barrel errors
export { CommandUsageError } from "#core/errors/CommandUsageError.ts";
// @end

// @barrel ports
export type * from "#core/ports";
// @end

export type { CommandLookup, ProgramInspector, Run } from "#core/apis";

export type {
  Annotation,
  ArgumentDeclaration,
  CommandAction,
  CommandDeclaration,
  CommandEntry,
  CommandInvocation,
  CommandMount,
  CommandPath,
  CommandRemark,
  CommandSource,
  DeclaredItem,
  DeclaredParameters,
  ExtensionDeclaration,
  ExtensionOptions,
  ExtensionSet,
  ExtensionSplit,
  ExtensionTakeOver,
  ExtensionWrap,
  FailureDescriber,
  ForwardingCommandDeclaration,
  Lazy,
  Loadable,
  LoadedDeclarations,
  OptionDeclaration,
  OptionKey,
  ParsingCommandDeclaration,
  PathLazy,
  ProgramDeclaration,
  Resolution,
  ResolutionSettings,
  ResolvedOptions,
  RunContext,
  RunFailure,
  RunSettings,
  RunSlot,
  SetRequest,
  Source,
  SubcommandListing,
  SubcommandMatch,
  TakeOverRequest,
  UnavailableCommand,
  WrapRequest,
} from "#core/types";
