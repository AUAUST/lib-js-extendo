import type { PerformanceEntry, PerformanceMeasure } from "node:perf_hooks";

import { runPhases } from "#core/constants";
import { createPendingReporter } from "#core/factories/createPendingReporter.ts";
import { createRunVerbosity } from "#core/factories/createRunVerbosity.ts";
import { applySets } from "#core/operations/applySets.ts";
import { applyWraps } from "#core/operations/applyWraps.ts";
import { dropClosedOutput } from "#core/operations/dropClosedOutput.ts";
import { executeProgram } from "#core/operations/executeProgram.ts";
import { isDebugEnvironment } from "#core/operations/isDebugEnvironment.ts";
import { reportCommandError } from "#core/operations/reportCommandError.ts";
import { resolveRun } from "#core/operations/resolveRun.ts";
import { withRunContext } from "#core/operations/withRunContext.ts";
import { createRun } from "#core/utils/createRun.ts";
import { isCommandUsageError } from "#core/utils/isCommandUsageError.ts";
import { isFailingExitCode } from "#core/utils/isFailingExitCode.ts";
import { readPrinters } from "#core/utils/readPrinters.ts";
import { toDebugVariable } from "#core/utils/toDebugVariable.ts";
import type { RunVerbosity } from "#core/apis";
import type {
  CommandPath,
  ExtensionDeclaration,
  FailureDescriber,
  ProgramDeclaration,
  RunContext,
  RunResolution,
  RunSettings,
} from "#core/types";
import type { OpenOutput, Output, ScenarioPrinters } from "#scenarios";

const abortingSignals = ["SIGHUP", "SIGINT", "SIGTERM"] as const;

function readProcessStart(): number {
  return 0;
}

function readRunPhases(
  startup: PerformanceMeasure,
  started: number,
): PerformanceEntry[] {
  const entries = [
    ...performance.getEntriesByType("mark"),
    ...performance.getEntriesByType("measure"),
  ];

  return [startup, ...entries.filter(({ startTime }) => startTime >= started)];
}

function findDebugOption(
  extensions: readonly ExtensionDeclaration[],
): string | undefined {
  return extensions.find(({ set }) => {
    return set?.debugOption !== undefined;
  })?.set?.debugOption;
}

function listGivenNames({ given }: RunResolution): ReadonlySet<string> {
  return new Set(
    [...given.keys()].map(({ name }) => {
      return name;
    }),
  );
}

function readScenario(resolution: RunResolution): string | undefined {
  return resolution.kind === "takeOver" ? undefined : resolution.scenario;
}

async function settleFailureDebug(
  resolveDebug: RunSettings["resolveDebug"],
  context: RunContext,
): Promise<void> {
  try {
    await resolveDebug?.(context);
  } catch {
    return;
  }
}

function listenForAborts(signal: AbortSignal | undefined): {
  signal: AbortSignal;
  stopListening(): void;
} {
  const controller = new AbortController();

  function stopListening() {
    for (const aborting of abortingSignals) {
      process.off(aborting, abort);
    }
  }

  function abort(received: NodeJS.Signals) {
    controller.abort();
    stopListening();

    process.kill(process.pid, received);
  }

  for (const aborting of abortingSignals) {
    process.once(aborting, abort);
  }

  return {
    signal: signal === undefined
      ? controller.signal
      : AbortSignal.any([controller.signal, signal]),
    stopListening,
  };
}

/**
 * What a run reached so far, which its failures and wraps read.
 */
interface RunProgress {
  path?: CommandPath;
  opened?: OpenOutput;
  /**
   * The names of the extensions' options given.
   */
  given: ReadonlySet<string>;
  failed: boolean;
  describe?: FailureDescriber | undefined;
}

/**
 * Hands `error` to the run's failure handler, or reports it without one, once
 * the debug level settles.
 *
 * @effectful
 */
async function handleFailure(
  error: unknown,
  {
    args,
    context,
    progress,
    verbosity,
    debugVariable,
    debugOption,
  }: {
    args: readonly string[];
    context: RunContext;
    progress: RunProgress;
    verbosity: RunVerbosity;
    debugVariable: string;
    debugOption: string | undefined;
  },
  {
    onError,
    resolveDebug,
    explain,
  }: {
    onError: RunSettings["onError"];
    resolveDebug: RunSettings["resolveDebug"];
    explain: RunSettings["explain"];
  },
): Promise<void> {
  const { reporter } = context;

  async function report(): Promise<void> {
    if (!verbosity.isSettled() && !isCommandUsageError(error)) {
      await settleFailureDebug(resolveDebug, context);
    }

    process.exitCode = 1;

    if (isCommandUsageError(error)) {
      return void reporter.error(error.message);
    }

    reportCommandError(error, {
      reporter,
      debug: verbosity.read() === "debug",
      debugVariable,
      debugOption,
      describe: progress.describe,
      explanation: explain?.(error),
    });
  }

  await (onError === undefined
    ? report()
    : onError(error, {
        args,
        path: progress.path,
        reporter,
        report,
      }));
}

/**
 * Runs what the run's arguments resolved to, tracking in `progress` what describes
 * the failures of the invocation running.
 */
async function runResolution(
  program: ProgramDeclaration,
  resolution: RunResolution,
  {
    session,
    context,
    settings,
    progress,
  }: {
    session: OpenOutput;
    context: RunContext;
    settings: {
      readonly output: Output;
      readonly extensions: readonly ExtensionDeclaration[];
    };
    progress: RunProgress;
  },
): Promise<void> {
  if (resolution.kind === "invocation") {
    progress.describe = resolution.describe;
  }

  if (resolution.kind !== "chain") {
    return executeProgram(program, resolution, settings);
  }

  const { runChain } = await import("#core/operations/runChain.ts");

  await runChain(program, resolution.invocations, {
    session,
    context,
    settings,
    enter(invocation) {
      progress.describe = invocation.kind === "invocation"
        ? invocation.describe
        : undefined;
    },
  });
}

/**
 * Runs `program` on `argv`, the process's by default, within its run context,
 * printing through `output` for the run's scenario at the verbosity its extensions
 * set, else `debug` when `<ROOT>_DEBUG` is `1` or `true` or once a consumer calls
 * the run's `enableDebug`. A failure sets exit code 1.
 */
export async function runProgram(
  program: ProgramDeclaration,
  {
    output,
    extensions = [],
    argv = process.argv,
    signal,
    onError,
    resolveDebug,
    explain,
  }: RunSettings & {
    /**
     * Where the run prints, opened once its scenario resolves.
     */
    readonly output: Output;
  },
): Promise<void> {
  const startup = performance.measure(runPhases.startup);
  const started = performance.now();

  dropClosedOutput(process.stdout);
  dropClosedOutput(process.stderr);

  const debugVariable = toDebugVariable(program.root.name);

  const debugOption = findDebugOption(extensions);

  const verbosity = createRunVerbosity(isDebugEnvironment(debugVariable));

  const args = argv.slice(2);

  const { reporter: runReporter, settle } = createPendingReporter();

  const progress: RunProgress = { given: new Set(), failed: false };

  async function open(
    request: {
      scenario?: string | undefined;
      printers?: ScenarioPrinters | undefined;
    } = {},
  ): Promise<OpenOutput> {
    const opened = await output.open({
      ...request,
      verbosity: verbosity.read,
      readStart: readProcessStart,
    });

    progress.opened = opened;

    settle(opened.reporter);

    return opened;
  }

  const { signal: runSignal, stopListening } = listenForAborts(signal);

  const runScope: RunContext = {
    signal: runSignal,
    reporter: runReporter,
    run: createRun({
      reporter: runReporter,
      enableDebug: verbosity.enableDebug,
    }),
  };

  async function fail(error: unknown): Promise<void> {
    progress.failed = true;

    if (runSignal.aborted) {
      return;
    }

    if (progress.opened === undefined) {
      await open();
    }

    await handleFailure(
      error,
      {
        args,
        context: runScope,
        progress,
        verbosity,
        debugVariable,
        debugOption,
      },
      {
        onError,
        resolveDebug,
        explain,
      },
    );
  }

  try {
    await withRunContext(runScope, async () => {
      const resolution = await resolveRun(program, args, {
        output,
        extensions,
      });

      progress.path = resolution.path;

      progress.given = listGivenNames(resolution);

      const scenario = await applySets(extensions, progress.given, {
        values: resolution.values,
        setVerbosity: verbosity.set,
      });

      const session = await open({
        scenario: scenario ?? readScenario(resolution),
        printers: readPrinters(resolution),
      });

      await runResolution(program, resolution, {
        session,
        context: runScope,
        settings: { output, extensions },
        progress,
      });
    });
  } catch (error) {
    await fail(error);
  } finally {
    stopListening();
  }

  if (!runSignal.aborted) {
    progress.describe = undefined;

    try {
      await applyWraps(
        extensions,
        { given: progress.given, verbosity: verbosity.read() },
        () => {
          return {
            phases: readRunPhases(startup, started),
            failed: progress.failed || isFailingExitCode(process.exitCode),
            print(entry, kind) {
              if (verbosity.read() !== "silent") {
                progress.opened?.print(entry, kind);
              }
            },
          };
        },
      );
    } catch (error) {
      await fail(error);
    }
  }

  progress.opened?.finish();
}
