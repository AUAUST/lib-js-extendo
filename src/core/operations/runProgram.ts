import type { PerformanceEntry, PerformanceMeasure } from "node:perf_hooks";

import { runPhases } from "#core/constants";
import { createPendingReporter } from "#core/factories/createPendingReporter.ts";
import { dropClosedOutput } from "#core/operations/dropClosedOutput.ts";
import { executeProgram } from "#core/operations/executeProgram.ts";
import { isDebugEnvironment } from "#core/operations/isDebugEnvironment.ts";
import { reportCommandError } from "#core/operations/reportCommandError.ts";
import { resolveRun } from "#core/operations/resolveRun.ts";
import { runEngine } from "#core/operations/runEngine.ts";
import { withRunContext } from "#core/operations/withRunContext.ts";
import { createRun } from "#core/utils/createRun.ts";
import { isCommandUsageError } from "#core/utils/isCommandUsageError.ts";
import { isFailingExitCode } from "#core/utils/isFailingExitCode.ts";
import { readPrinters } from "#core/utils/readPrinters.ts";
import { toDebugVariable } from "#core/utils/toDebugVariable.ts";
import type {
  CommandPath,
  FailureDescriber,
  ProgramDeclaration,
  RunContext,
  RunResolution,
  RunSettings,
  WrapRequest,
} from "#core/types";
import type { Reporter, Verbosity } from "#reports";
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

/** @effectful */
function reportFailure(
  error: unknown,
  {
    explain,
    ...settings
  }: {
    reporter: Reporter;
    debug: boolean;
    debugVariable: string;
    debugOption: string | undefined;
    explain: ((error: unknown) => string | undefined) | undefined;
    describe: FailureDescriber | undefined;
  },
): void {
  process.exitCode = 1;

  if (isCommandUsageError(error)) {
    return void settings.reporter.error(error.message);
  }

  reportCommandError(error, { ...settings, explanation: explain?.(error) });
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

  const debugOption = extensions.find(({ set }) => {
    return set?.debugOption !== undefined;
  })?.set?.debugOption;

  let set: Verbosity | undefined;

  let unset: Verbosity = isDebugEnvironment(debugVariable)
    ? "debug"
    : "default";

  function getVerbosity(): Verbosity {
    return set ?? unset;
  }

  const args = argv.slice(2);

  const { reporter: runReporter, settle } = createPendingReporter();

  let path: CommandPath | undefined;

  let opened: OpenOutput | undefined;

  let given: ReadonlySet<string> = new Set();

  let failed = false;

  let describe: FailureDescriber | undefined;

  async function open(
    request: {
      scenario?: string | undefined;
      printers?: ScenarioPrinters | undefined;
    } = {},
  ): Promise<OpenOutput> {
    opened = await output.open({
      ...request,
      verbosity: getVerbosity,
      readStart: readProcessStart,
    });

    settle(opened.reporter);

    return opened;
  }

  function isTriggered({ options }: { readonly options: readonly string[] }) {
    return options.some((name) => given.has(name));
  }

  async function applySets({
    values,
  }: RunResolution): Promise<string | undefined> {
    let scenario: string | undefined;

    for (const extension of extensions) {
      const { set: declared } = extension;

      if (declared !== undefined && isTriggered(declared)) {
        await runEngine(extension, declared.engine, {
          values,
          setVerbosity(verbosity) {
            set = verbosity;
          },
          setScenario(name) {
            scenario = name;
          },
        });
      }
    }

    return scenario;
  }

  function enableDebug() {
    unset = "debug";
  }

  async function applyWraps(): Promise<void> {
    const wraps = extensions.flatMap((extension) => {
      const { wrap } = extension;

      return wrap !== undefined &&
        (isTriggered(wrap) || wrap.verbosity === getVerbosity())
        ? { extension, engine: wrap.engine }
        : [];
    });

    if (wraps.length === 0) {
      return;
    }

    const request: WrapRequest = {
      phases: readRunPhases(startup, started),
      failed: failed || isFailingExitCode(process.exitCode),
      print(entry, kind) {
        if (getVerbosity() !== "silent") {
          opened?.print(entry, kind);
        }
      },
    };

    for (const { extension, engine } of wraps) {
      await runEngine(extension, engine, request);
    }
  }

  const { signal: runSignal, stopListening } = listenForAborts(signal);

  const runScope: RunContext = {
    signal: runSignal,
    reporter: runReporter,
    run: createRun({ reporter: runReporter, enableDebug }),
  };

  async function fail(error: unknown): Promise<void> {
    failed = true;

    if (runSignal.aborted) {
      return;
    }

    if (opened === undefined) {
      await open();
    }

    async function report(): Promise<void> {
      if (
        set === undefined &&
        unset !== "debug" &&
        !isCommandUsageError(error)
      ) {
        await settleFailureDebug(resolveDebug, runScope);
      }

      reportFailure(error, {
        reporter: runReporter,
        debug: getVerbosity() === "debug",
        debugVariable,
        debugOption,
        explain,
        describe,
      });
    }

    await (onError === undefined
      ? report()
      : onError(error, {
          args,
          path,
          reporter: runReporter,
          report,
        }));
  }

  try {
    await withRunContext(runScope, async () => {
      const resolution = await resolveRun(program, args, {
        output,
        extensions,
      });

      path = resolution.path;

      given = new Set(
        [...resolution.given.keys()].map(({ name }) => {
          return name;
        }),
      );

      const scenario = await applySets(resolution);

      const session = await open({
        scenario: scenario ?? readScenario(resolution),
        printers: readPrinters(resolution),
      });

      if (resolution.kind === "invocation") {
        describe = resolution.describe;
      }

      if (resolution.kind !== "chain") {
        return executeProgram(program, resolution, { output, extensions });
      }

      const { runChain } = await import("#core/operations/runChain.ts");

      await runChain(program, resolution.invocations, {
        session,
        context: runScope,
        settings: { output, extensions },
        enter(invocation) {
          describe = invocation.kind === "invocation"
            ? invocation.describe
            : undefined;
        },
      });
    });
  } catch (error) {
    await fail(error);
  } finally {
    stopListening();
  }

  if (!runSignal.aborted) {
    describe = undefined;

    try {
      await applyWraps();
    } catch (error) {
      await fail(error);
    }
  }

  opened?.finish();
}
