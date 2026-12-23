import { interruptedExitCode } from "#engine/constants";
import { createDeferrals } from "#engine/factories/createDeferrals.ts";
import { createRun } from "#engine/factories/createRun.ts";
import { createRunOutput } from "#engine/factories/createRunOutput.ts";
import { createRunVerbosity } from "#engine/factories/createRunVerbosity.ts";
import { applySets } from "#engine/operations/applySets.ts";
import { applyWraps } from "#engine/operations/applyWraps.ts";
import { dropClosedOutput } from "#engine/operations/dropClosedOutput.ts";
import { executeRun } from "#engine/operations/executeRun.ts";
import { inspectProgram } from "#engine/operations/inspectProgram.ts";
import { isDebugEnvironment } from "#engine/operations/isDebugEnvironment.ts";
import { listenForAborts } from "#engine/operations/listenForAborts.ts";
import { measureStartup } from "#engine/operations/measureStartup.ts";
import { reportAbort } from "#engine/operations/reportAbort.ts";
import { reportRunFailure } from "#engine/operations/reportRunFailure.ts";
import { resolveRun } from "#engine/operations/resolveRun.ts";
import { runStep } from "#engine/operations/runStep.ts";
import { isFailingExitCode } from "#engine/utils/isFailingExitCode.ts";
import { toDebugVariable } from "#engine/utils/toDebugVariable.ts";
import type {
  FailureDescriber,
  ProgramDeclaration,
  Resolution,
  RunContext,
} from "#declarations";
import type { RunResolution, RunSettings } from "#engine/types";
import type { Output } from "#scenarios";

function listGivenNames(
  resolution: RunResolution | undefined,
): ReadonlySet<string> {
  return new Set([...(resolution?.given.keys() ?? [])].map(({ name }) => name));
}

function readScenario(resolution: RunResolution): string | undefined {
  return resolution.kind === "takeOver" ? undefined : resolution.scenario;
}

/**
 * Runs `program` on `argv`, the process's by default, within its run context,
 * printing through `output` for the run's scenario at the verbosity its extensions
 * set, else `debug` when `<ROOT>_DEBUG` is `1` or `true` or once the run's
 * `enableDebug` is called. A failure sets exit code 1, an abort 130.
 */
export async function runProgram(
  program: ProgramDeclaration,
  {
    output,
    extensions = [],
    argv = process.argv,
    signal: given,
    ...handlers
  }: RunSettings & {
    /**
     * Where the run prints, opened once its scenario resolves.
     */
    readonly output: Output;
  },
): Promise<void> {
  const readPhases = measureStartup();

  dropClosedOutput(process.stdout);
  dropClosedOutput(process.stderr);

  const args = argv.slice(2);
  const debugVariable = toDebugVariable(program.root.name);
  const verbosity = createRunVerbosity(isDebugEnvironment(debugVariable));
  const runOutput = createRunOutput(output, verbosity.read);
  const { reporter } = runOutput;

  const deferrals = createDeferrals();

  const { signal, stopListening } = listenForAborts(given, {
    end() {
      return deferrals.settle().finally(runOutput.finish);
    },
    endAtOnce: runOutput.finishAtOnce,
  });

  const { run, setProgram } = createRun({
    reporter,
    enableDebug: verbosity.enableDebug,
    defer(cleanup) {
      const describeCleanup = describe;

      return deferrals.defer(cleanup, (error) => {
        return reportFailure(error, describeCleanup);
      });
    },
  });

  const context: RunContext = {
    signal,
    reporter,
    run,
  };

  let resolution: RunResolution | undefined;
  let describe: FailureDescriber | undefined;
  let failed = false;

  function enter(invocation: Resolution) {
    describe = invocation.kind === "invocation"
      ? invocation.describe
      : undefined;
  }

  async function execute() {
    const settings = { output, extensions };

    resolution = await resolveRun(program, args, settings);

    const { values } = resolution;

    setProgram(await inspectProgram(program, settings, values));

    const scenario = await applySets(extensions, listGivenNames(resolution), {
      values,
      setVerbosity: verbosity.set,
    });

    const session = await runOutput.open({
      scenario: scenario ?? readScenario(resolution),
    });

    await executeRun(resolution, {
      session,
      context,
      extensions,
      enter,
    });
  }

  async function wrap() {
    describe = undefined;

    await applyWraps(
      extensions,
      { given: listGivenNames(resolution), verbosity: verbosity.read() },
      () => {
        return {
          phases: readPhases(),
          failed: failed || isFailingExitCode(process.exitCode),
          print: runOutput.print,
        };
      },
    );
  }

  async function reportFailure(
    error: unknown,
    describeFailure: FailureDescriber | undefined,
  ) {
    failed = true;

    await runOutput.ensureOpen();

    await reportRunFailure(error, {
      context,
      args,
      path: resolution?.path,
      describe: describeFailure,
      verbosity,
      debugVariable,
      extensions,
      handlers,
    });
  }

  async function fail(error: unknown) {
    if (!signal.aborted) {
      return reportFailure(error, describe);
    }

    await runOutput.ensureOpen();

    reportAbort(error, reporter);
  }

  const step = {
    context,
    deferrals,
    onError: fail,
  };

  try {
    await runStep(execute, step);

    if (!signal.aborted) {
      await runStep(wrap, step);
    }

    if (signal.aborted && !isFailingExitCode(process.exitCode)) {
      process.exitCode = interruptedExitCode;
    }
  } finally {
    await runOutput.finish().finally(stopListening).finally(deferrals.close);
  }
}
