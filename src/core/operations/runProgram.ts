import { createProgramInspector } from "#core/factories/createProgramInspector.ts";
import { createRun } from "#core/factories/createRun.ts";
import { createRunOutput } from "#core/factories/createRunOutput.ts";
import { createRunVerbosity } from "#core/factories/createRunVerbosity.ts";
import { applySets } from "#core/operations/applySets.ts";
import { applyWraps } from "#core/operations/applyWraps.ts";
import { composeProgram } from "#core/operations/composeProgram.ts";
import { dropClosedOutput } from "#core/operations/dropClosedOutput.ts";
import { executeResolution } from "#core/operations/executeResolution.ts";
import { isDebugEnvironment } from "#core/operations/isDebugEnvironment.ts";
import { listenForAborts } from "#core/operations/listenForAborts.ts";
import { measureStartup } from "#core/operations/measureStartup.ts";
import { readCommandMemory } from "#core/operations/readCommandMemory.ts";
import { reportRunFailure } from "#core/operations/reportRunFailure.ts";
import { resolveRun } from "#core/operations/resolveRun.ts";
import { withRunContext } from "#core/operations/withRunContext.ts";
import { isFailingExitCode } from "#core/utils/isFailingExitCode.ts";
import { readPrinters } from "#core/utils/readPrinters.ts";
import { toDebugVariable } from "#core/utils/toDebugVariable.ts";
import type {
  FailureDescriber,
  ProgramDeclaration,
  Resolution,
  RunContext,
  RunResolution,
  RunSettings,
} from "#core/types";
import type { Output } from "#scenarios";

function listGivenNames(
  resolution: RunResolution | undefined,
): ReadonlySet<string> {
  return new Set(
    [...(resolution?.given.keys() ?? [])].map(({ name }) => {
      return name;
    }),
  );
}

function readDescriber(resolution: Resolution): FailureDescriber | undefined {
  return resolution.kind === "invocation" ? resolution.describe : undefined;
}

function readScenario(resolution: RunResolution): string | undefined {
  return resolution.kind === "takeOver" ? undefined : resolution.scenario;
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

  const { run, setProgram } = createRun({
    reporter,
    enableDebug: verbosity.enableDebug,
  });

  const { signal, stopListening } = listenForAborts(given);

  const context: RunContext = {
    signal,
    reporter,
    run,
  };

  let resolution: RunResolution | undefined;
  let describe: FailureDescriber | undefined;
  let failed = false;

  function enter(invocation: Resolution) {
    describe = readDescriber(invocation);
  }

  async function execute() {
    const settings = { output, extensions };

    resolution = await resolveRun(program, args, settings);

    const { values } = resolution;
    const memory = readCommandMemory();

    setProgram(
      createProgramInspector(await composeProgram(program, settings, memory), {
        memory,
        extensions,
        values,
      }),
    );

    const scenario = await applySets(extensions, listGivenNames(resolution), {
      values,
      setVerbosity: verbosity.set,
    });

    const session = await runOutput.open({
      scenario: scenario ?? readScenario(resolution),
      printers: readPrinters(resolution),
    });

    if (resolution.kind !== "chain") {
      enter(resolution);

      return executeResolution(resolution, { extensions });
    }

    const { runChain } = await import("#core/operations/runChain.ts");

    await runChain(resolution.invocations, {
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

  async function fail(error: unknown) {
    failed = true;

    if (signal.aborted) {
      return;
    }

    await runOutput.ensureOpen();

    await reportRunFailure(error, {
      context,
      args,
      path: resolution?.path,
      describe,
      verbosity,
      debugVariable,
      extensions,
      handlers,
    });
  }

  try {
    await withRunContext(context, execute);
  } catch (error) {
    await fail(error);
  } finally {
    stopListening();
  }

  if (!signal.aborted) {
    try {
      await wrap();
    } catch (error) {
      await fail(error);
    }
  }

  runOutput.finish();
}
