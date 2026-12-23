import { createDeferrals } from "#engine/factories/createDeferrals.ts";
import { createRun } from "#engine/factories/createRun.ts";
import { createRunOutput } from "#engine/factories/createRunOutput.ts";
import { createRunVerbosity } from "#engine/factories/createRunVerbosity.ts";
import { createRunWatch } from "#engine/factories/createRunWatch.ts";
import { applySets } from "#engine/operations/applySets.ts";
import { applyWraps } from "#engine/operations/applyWraps.ts";
import { dropClosedOutput } from "#engine/operations/dropClosedOutput.ts";
import { executeRun } from "#engine/operations/executeRun.ts";
import { isDebugEnvironment } from "#engine/operations/isDebugEnvironment.ts";
import { listenForAborts } from "#engine/operations/listenForAborts.ts";
import { measureStartup } from "#engine/operations/measureStartup.ts";
import { reportAbort } from "#engine/operations/reportAbort.ts";
import { reportRunFailure } from "#engine/operations/reportRunFailure.ts";
import { resolveRun } from "#engine/operations/resolveRun.ts";
import { runSteps } from "#engine/operations/runSteps.ts";
import { describeRunning } from "#engine/utils/describeRunning.ts";
import { isFailingExitCode } from "#engine/utils/isFailingExitCode.ts";
import { toDebugVariable } from "#engine/utils/toDebugVariable.ts";
import type {
  ExtensionDeclaration,
  FailureDescriber,
  ProgramDeclaration,
  Resolution,
  RunContext,
} from "#declarations";
import type { RunOutput, RunVerbosity } from "#engine/apis";
import type { RunResolution, RunSettings } from "#engine/types";
import type { OpenOutput, Output } from "#scenarios";

function listGivenNames(
  resolution: RunResolution | undefined,
): ReadonlySet<string> {
  return new Set([...(resolution?.given.keys() ?? [])].map(({ name }) => name));
}

function readScenario(resolution: RunResolution): string | undefined {
  return resolution.kind === "takeOver" ? undefined : resolution.scenario;
}

function readDescriber(
  invocation: Resolution | undefined,
): FailureDescriber | undefined {
  return invocation?.kind === "invocation" ? invocation.describe : undefined;
}

/**
 * Lets the extensions `resolution` triggers set the run, then opens its output,
 * with what those failing threw.
 */
async function openRun(
  resolution: RunResolution,
  {
    extensions,
    verbosity,
    runOutput,
  }: {
    readonly extensions: readonly ExtensionDeclaration[];
    readonly verbosity: RunVerbosity;
    readonly runOutput: RunOutput;
  },
): Promise<{
  readonly session: OpenOutput;
  readonly failures: readonly unknown[];
}> {
  const {
    scenario,
    failures,
  } = await applySets(extensions, listGivenNames(resolution), {
    values: resolution.values,
    scenario: readScenario(resolution),
    setVerbosity: verbosity.set,
  });

  return { session: await runOutput.open({ scenario }), failures };
}

interface PrintedRunSettings extends RunSettings {
  /**
   * Where the run prints, opened once its scenario resolves.
   */
  readonly output: Output;
}

/**
 * Runs `program` on `argv`, the process's by default, within its run context,
 * printing through `output` at the verbosity its extensions set, else `debug`
 * when `<ROOT>_DEBUG` is `1` or `true` or `enableDebug` is called. A failure
 * sets exit code 1, an abort 130; an uncaught error or endless wait fails it.
 */
export async function runProgram(
  program: ProgramDeclaration,
  {
    output,
    extensions: given = [],
    argv = process.argv,
    signal,
    ...handlers
  }: PrintedRunSettings,
): Promise<void> {
  const readPhases = measureStartup();

  dropClosedOutput(process.stdout);
  dropClosedOutput(process.stderr);

  const args = argv.slice(2);
  const debugVariable = toDebugVariable(program.root.name);
  const verbosity = createRunVerbosity(isDebugEnvironment(debugVariable));
  const runOutput = createRunOutput(output, verbosity.read);

  const deferrals = createDeferrals();

  const aborts = listenForAborts(signal, {
    end: () => deferrals.settle().finally(runOutput.finish),
    endAtOnce: runOutput.finishAtOnce,
  });

  const watch = createRunWatch(aborts.fail);

  const { run, setProgram } = createRun({
    reporter: runOutput.reporter,
    enableDebug: verbosity.enableDebug,
    defer(cleanup) {
      const describeCleanup = readDescriber(entered);

      return deferrals.defer(
        () => watch.guard(cleanup, () => "A deferred cleanup"),
        (error) => reportFailure(error, describeCleanup),
      );
    },
  });

  const context: RunContext = {
    signal: aborts.signal,
    reporter: runOutput.reporter,
    run,
  };

  let extensions = given;
  let resolution: RunResolution | undefined;
  let entered: Resolution | undefined;
  let failed = false;

  async function execute() {
    const resolved = await resolveRun(program, args, { output, extensions });

    ({ resolution, extensions } = resolved);

    setProgram(resolved.inspector);

    const { session, failures } = await openRun(resolution, {
      extensions,
      verbosity,
      runOutput,
    });

    await executeRun(resolution, {
      session,
      context,
      extensions,
      failures,
      enter(invocation) {
        entered = invocation;
      },
    });
  }

  async function wrap() {
    entered = undefined;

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

  function fail(error: unknown): () => Promise<void> {
    if (aborts.isAborted()) {
      return () => reportAbort(error, runOutput);
    }

    const describeFailure = readDescriber(entered);

    return () => reportFailure(error, describeFailure);
  }

  try {
    await runSteps(
      {
        execute,
        wrap,
        describe: () => describeRunning(program.root.name, entered),
      },
      {
        watch,
        isAborted: aborts.isAborted,
        step: {
          context,
          deferrals,
          onError: fail,
        },
      },
    );
  } finally {
    await runOutput
      .finish()
      .finally(aborts.stopListening)
      .finally(deferrals.close)
      .finally(watch.stop);
  }
}
