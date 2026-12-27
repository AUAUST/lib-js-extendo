import { freeze, isString } from "@auaust/toolkit";
import { assemble, flatMap, includes, join, map } from "@auaust/toolkit/array";
import { awaitAll, awaitAllSettled } from "@auaust/toolkit/async";

import {
  defer,
  getRunContext,
  type CommandDeclaration,
  type CommandEntry,
  type CommandPath,
  type ParsingCommandDeclaration,
  type ProgramDeclaration,
} from "#declarations";
import { createEntryInspector } from "#engine/factories/createEntryInspector.ts";
import { createProgramInspector } from "#engine/factories/createProgramInspector.ts";
import { createRun } from "#engine/factories/createRun.ts";
import { createStepReader } from "#engine/factories/createStepReader.ts";
import { composeProgram } from "#engine/operations/composeProgram.ts";
import { loadChoices } from "#engine/operations/loadChoices.ts";
import { loadCommandLayers } from "#engine/operations/loadCommandLayers.ts";
import { readCommandMemory } from "#engine/operations/readCommandMemory.ts";
import { throwFailures } from "#engine/operations/throwFailures.ts";
import { withRunContext } from "#engine/operations/withRunContext.ts";
import { checkConflictNames } from "#engine/utils/checkConflictNames.ts";
import { indexOptions } from "#engine/utils/indexOptions.ts";
import { listNames } from "#engine/utils/listNames.ts";
import { recordValues } from "#engine/utils/recordValues.ts";
import type { StepReader } from "#engine/apis";
import type {
  CommandMemory,
  ComposedProgram,
  ProgramCheck,
  ResolutionSettings,
} from "#engine/types";

interface Findings extends ProgramCheck {
  readonly mistakes: readonly Error[];
}

interface CheckContext {
  readonly composed: ComposedProgram;
  readonly reader: CommandMemory["reader"];
  readonly steps: StepReader;
  readonly inspect: ReturnType<typeof createEntryInspector>;
}

/**
 * A command of the program, below the `ancestors` holding it.
 */
interface Position {
  readonly declaration: CommandDeclaration;
  readonly path: CommandPath;
  readonly ancestors: readonly CommandDeclaration[];
}

function joinFindings(findings: readonly Findings[]): Findings {
  return {
    mistakes: flatMap(findings, ({ mistakes }) => mistakes),
    unavailable: flatMap(findings, ({ unavailable }) => unavailable),
  };
}

/**
 * The mistakes `errors` are, met checking the command at `path`.
 */
function blame(
  { composed: { root } }: CheckContext,
  path: CommandPath,
  errors: readonly unknown[],
): Findings {
  return {
    mistakes: map(errors, (cause) => {
      return new Error(
        `The declaration of '${join([root.name, ...path], " ")}' is mistaken`,
        { cause },
      );
    }),
    unavailable: [],
  };
}

/**
 * @throws {TypeError} When the description of `described` loads no text.
 * @throws {unknown} What it fails to load with.
 */
async function checkDescription(
  {
    kind,
    name,
    description,
  }: {
    readonly kind: string;
    readonly name: string;
    readonly description?: unknown;
  },
  path: CommandPath,
  reader: CommandMemory["reader"],
): Promise<void> {
  if (description === undefined || isString(description)) {
    return;
  }

  if (!isString(await reader.load(description, path))) {
    throw new TypeError(
      `The description of the '${name}' ${kind === "option" || kind === "argument" ? kind : "command"} loads no text`,
    );
  }
}

/**
 * What `declaration`, the command at `path`, fails its own checks with, its
 * subcommands aside.
 */
async function checkParameters(
  declaration: ParsingCommandDeclaration,
  path: CommandPath,
  { composed, reader }: CheckContext,
): Promise<readonly unknown[]> {
  const layers = await loadCommandLayers(declaration, path, reader);

  const runOptions = [...composed.options.keys()];

  const [, failures] = await awaitAllSettled([
    ...map([...layers.options, ...layers.arguments], (declared) => {
      return checkDescription(declared, path, reader);
    }),
    Promise.try(() => {
      if (layers.holdsEveryOption && composed.failures.length === 0) {
        checkConflictNames(declaration, layers, runOptions);
      }
    }),
    Promise.try(() => {
      indexOptions(
        declaration,
        [...layers.options, ...runOptions],
        composed.options,
      );
    }),
  ]);

  return [...layers.failures, ...failures];
}

/**
 * What routing to `entry` of `group` by each of its names meets first
 * before reaching it.
 */
async function checkRouting(
  entry: CommandEntry,
  group: ParsingCommandDeclaration,
  programPath: CommandPath,
  { steps }: CheckContext,
): Promise<readonly unknown[]> {
  const located = await awaitAll(
    map(listNames(entry), (name) => {
      return steps.locate(group, programPath, name);
    }),
  );

  return flatMap(located, ({ failure }) => {
    return failure === undefined ? [] : [failure.error];
  }).slice(0, 1);
}

async function checkSubcommands(
  group: ParsingCommandDeclaration,
  { path, ancestors }: Position,
  context: CheckContext,
): Promise<Findings> {
  const programPath = [context.composed.root.name, ...path];

  const {
    entries,
    repeats,
    failures,
  } = await context.steps.list(group, programPath);

  async function checkEntry(entry: CommandEntry): Promise<Findings> {
    const entryPath = freeze([...path, entry.name]);

    const errors = assemble(
      flatMap(repeats, (repeat) => {
        return repeat.entry === entry ? [repeat.error] : [];
      }),
      failures.length === 0 &&
        (await checkRouting(entry, group, programPath, context)),
    );

    const blamed = blame(context, entryPath, errors);

    try {
      const inspected = await context.inspect(entry, programPath);

      return joinFindings([
        blamed,
        inspected.kind === "unavailable"
          ? {
              mistakes: [],
              unavailable: [
                freeze({
                  path: entryPath,
                  reason: inspected.command.reason,
                }),
              ],
            }
          : await checkCommand(
              {
                declaration: inspected.command,
                path: entryPath,
                ancestors: [...ancestors, group],
              },
              context,
            ),
      ]);
    } catch (error) {
      return joinFindings([blamed, blame(context, entryPath, [error])]);
    }
  }

  return joinFindings([
    blame(context, path, failures),
    ...(await awaitAll(map(entries, checkEntry))),
  ]);
}

/**
 * The mistakes in what the options extensions add load, which no command's own
 * checks meet, each blaming its extension.
 */
async function checkExtensionOptions({
  composed,
  reader,
}: Pick<CheckContext, "composed" | "reader">): Promise<readonly Error[]> {
  const found = await awaitAll(
    map([...composed.options], async ([option, extension]) => {
      const [, failures] = await awaitAllSettled<unknown>([
        checkDescription(option, [], reader),
        loadChoices(reader, option, []),
      ]);

      return map(failures, (cause) => {
        return new Error(
          `The declaration of the '${extension.name}' extension is mistaken`,
          { cause },
        );
      });
    }),
  );

  return flatMap(found, (mistakes) => mistakes);
}

/**
 * Checks the command at `position` and those below it, a group holding
 * itself only once.
 */
async function checkCommand(
  position: Position,
  context: CheckContext,
): Promise<Findings> {
  const { declaration, path, ancestors } = position;

  if (includes(ancestors, declaration)) {
    return joinFindings([]);
  }

  const [, undescribed] = await awaitAllSettled([
    checkDescription(declaration, path, context.reader),
  ]);

  const described = blame(context, path, undescribed);

  if (declaration.kind === "forwarding") {
    return described;
  }

  return joinFindings([
    described,
    blame(context, path, await checkParameters(declaration, path, context)),
    await checkSubcommands(declaration, position, context),
  ]);
}

/**
 * Loads every declaration of `program`, composed with the extensions of
 * `settings`, and makes each check resolving a command does, calling no action,
 * within a run of its own reporting and deferring to the caller's.
 *
 * @throws {unknown} Its only mistake, or an error joining several, each naming
 * its command's path.
 */
export async function checkDeclarations(
  program: ProgramDeclaration,
  settings: ResolutionSettings,
): Promise<ProgramCheck> {
  const outer = getRunContext();

  const { run, setProgram } = createRun({
    reporter: outer.reporter,
    enableDebug: outer.run.enableDebug,
    defer: (cleanup) => withRunContext(outer, () => defer(cleanup)),
  });

  const {
    mistakes,
    unavailable,
  } = await withRunContext({ ...outer, run }, async () => {
    const memory = readCommandMemory();

    const composed = await composeProgram(program, settings, memory);

    const { root, options, extensions, failures } = composed;

    setProgram(
      createProgramInspector(composed, {
        memory,
        extensions,
        values: recordValues([...options.keys()], new Map()),
      }),
    );

    const misdeclared = map(failures, ({ position, error }) => {
      return new Error(
        `The declaration of the extension at position ${position} is mistaken`,
        { cause: error },
      );
    });

    const checked = await checkCommand(
      {
        declaration: root,
        path: freeze([]),
        ancestors: [],
      },
      {
        composed,
        reader: memory.reader,
        steps: createStepReader(memory, (load) => load()),
        inspect: createEntryInspector(memory, (load) => load()),
      },
    );

    const unread = await checkExtensionOptions({
      composed,
      reader: memory.reader,
    });

    return joinFindings([
      { mistakes: [...misdeclared, ...unread], unavailable: [] },
      checked,
    ]);
  });

  throwFailures(mistakes);

  return freeze({ unavailable: freeze(unavailable) });
}
