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

export { describeArgumentUsage } from "#core/operations/describeArgumentUsage.ts";
export { describeCommandUsage } from "#core/operations/describeCommandUsage.ts";
export { describeOptionFlags } from "#core/operations/describeOptionFlags.ts";
export { findRunContext } from "#core/operations/findRunContext.ts";
export { getRunContext } from "#core/operations/getRunContext.ts";
export { isDebugEnvironment } from "#core/operations/isDebugEnvironment.ts";
export { reportCommandError } from "#core/operations/reportCommandError.ts";
export { resolveInvocation } from "#core/operations/resolveInvocation.ts";
export { runProgram } from "#core/operations/runProgram.ts";

// @barrel apis
export type * from "#core/apis";
// @end

// @barrel errors
export { CommandUsageError } from "#core/errors/CommandUsageError.ts";
// @end

// @barrel utils
export { agreesInRun } from "#core/utils/agreesInRun.ts";
export { conflictingOptions } from "#core/utils/conflictingOptions.ts";
export { deferRejections } from "#core/utils/deferRejections.ts";
export { describeError } from "#core/utils/describeError.ts";
export { describeFailures } from "#core/utils/describeFailures.ts";
export { describeThrown } from "#core/utils/describeThrown.ts";
export { disagreeingRunOption } from "#core/utils/disagreeingRunOption.ts";
export { freezeInput } from "#core/utils/freezeInput.ts";
export { indexOptions } from "#core/utils/indexOptions.ts";
export { isCommand } from "#core/utils/isCommand.ts";
export { isCommandUsageError } from "#core/utils/isCommandUsageError.ts";
export { isEntry } from "#core/utils/isEntry.ts";
export { isFailingExitCode } from "#core/utils/isFailingExitCode.ts";
export { isSource } from "#core/utils/isSource.ts";
export { isTriggered } from "#core/utils/isTriggered.ts";
export { listNames } from "#core/utils/listNames.ts";
export { loadLazy } from "#core/utils/loadLazy.ts";
export { mergeCommandSources } from "#core/utils/mergeCommandSources.ts";
export { readPrinters } from "#core/utils/readPrinters.ts";
export { recordValues } from "#core/utils/recordValues.ts";
export { splitSettled } from "#core/utils/splitSettled.ts";
export { suggestName } from "#core/utils/suggestName.ts";
export { toDebugVariable } from "#core/utils/toDebugVariable.ts";
export { toOptionKey } from "#core/utils/toOptionKey.ts";
export { toSources } from "#core/utils/toSources.ts";
export type * from "#core/utils/agreesInRun.ts";
export type * from "#core/utils/conflictingOptions.ts";
export type * from "#core/utils/deferRejections.ts";
export type * from "#core/utils/describeError.ts";
export type * from "#core/utils/describeFailures.ts";
export type * from "#core/utils/describeThrown.ts";
export type * from "#core/utils/disagreeingRunOption.ts";
export type * from "#core/utils/freezeInput.ts";
export type * from "#core/utils/indexOptions.ts";
export type * from "#core/utils/isCommand.ts";
export type * from "#core/utils/isCommandUsageError.ts";
export type * from "#core/utils/isEntry.ts";
export type * from "#core/utils/isFailingExitCode.ts";
export type * from "#core/utils/isSource.ts";
export type * from "#core/utils/isTriggered.ts";
export type * from "#core/utils/listNames.ts";
export type * from "#core/utils/loadLazy.ts";
export type * from "#core/utils/mergeCommandSources.ts";
export type * from "#core/utils/readPrinters.ts";
export type * from "#core/utils/recordValues.ts";
export type * from "#core/utils/splitSettled.ts";
export type * from "#core/utils/suggestName.ts";
export type * from "#core/utils/toDebugVariable.ts";
export type * from "#core/utils/toOptionKey.ts";
export type * from "#core/utils/toSources.ts";
// @end

// @barrel types
export type * from "#core/types";
// @end

// @barrel factories
export { createCommandLookup } from "#core/factories/createCommandLookup.ts";
export { createCommandMemory } from "#core/factories/createCommandMemory.ts";
export { createPendingReporter } from "#core/factories/createPendingReporter.ts";
export { createPhaseTimer } from "#core/factories/createPhaseTimer.ts";
export { createProgramInspector } from "#core/factories/createProgramInspector.ts";
export { createRun } from "#core/factories/createRun.ts";
export { createRunOutput } from "#core/factories/createRunOutput.ts";
export { createRunVerbosity } from "#core/factories/createRunVerbosity.ts";
export { createSourceReader } from "#core/factories/createSourceReader.ts";
export { createSourceWalker } from "#core/factories/createSourceWalker.ts";
export { createStepReader } from "#core/factories/createStepReader.ts";
// @end
