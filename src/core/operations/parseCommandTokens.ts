import { parseArgs, type ParseArgsOptionsConfig } from "node:util";

import { isArray } from "@auaust/toolkit";
import { assemble } from "@auaust/toolkit/array";
import { defined, keys, record } from "@auaust/toolkit/object";

import { CommandUsageError } from "#core/errors/CommandUsageError.ts";
import { describeCommandUsage } from "#core/operations/describeCommandUsage.ts";
import { describeOptionFlags } from "#core/operations/describeOptionFlags.ts";
import { parseUsageValue } from "#core/operations/parseUsageValue.ts";
import { agreesInRun } from "#core/utils/agreesInRun.ts";
import { disagreeingRunOption } from "#core/utils/disagreeingRunOption.ts";
import { indexOptions } from "#core/utils/indexOptions.ts";
import { suggestName } from "#core/utils/suggestName.ts";
import type {
  ArgumentDeclaration,
  CommandPath,
  CommandTokens,
  ComposedProgram,
  LoadedChoices,
  OptionDeclaration,
  ParsingCommandDeclaration,
} from "#core/types";

const negativeNumber = /^-(?:\d+|\d*\.\d+)(?:e[+-]?\d+)?$/u;

type ParseToken = NonNullable<ReturnType<typeof parseArgs>["tokens"]>[number];

type OptionToken = Extract<ParseToken, { kind: "option" }>;

function findNegativeArguments(
  args: readonly string[],
  tokens: readonly ParseToken[],
  known: ReadonlyMap<string, OptionDeclaration>,
): ReadonlySet<number> {
  const numbers = new Set<number>();

  for (const token of tokens) {
    if (
      token.kind === "option" &&
      negativeNumber.test(args[token.index] ?? "") &&
      !isDeclaredFlag(known.get(token.name), token)
    ) {
      numbers.add(token.index);
    }
  }

  return numbers;
}

function isDeclaredFlag(
  option: OptionDeclaration | undefined,
  token: OptionToken,
): boolean {
  return (
    option !== undefined &&
    !(option.type === "boolean" && token.inlineValue === true)
  );
}

function createParseConfig(
  known: ReadonlyMap<string, OptionDeclaration>,
): ParseArgsOptionsConfig {
  return record(
    [...known.values()].map(({ name, type, short }) => {
      return [name, defined({ type, short })];
    }),
  );
}

function suggestOption(
  flag: string,
  known: ReadonlyMap<string, OptionDeclaration>,
): string {
  return flag.startsWith("--")
    ? suggestName(
        flag,
        keys(createParseConfig(known)).map((name) => {
          return `--${name}`;
        }),
      )
    : "";
}

function describeUnknownOption(
  token: OptionToken,
  raw: string,
  { declaration, declared, known, path }: TokenContext,
): string {
  const named = token.rawName.startsWith("--")
    ? declared.find((argument) => {
        return argument.name === token.name;
      })
    : undefined;

  if (named !== undefined) {
    return `unknown option '${token.rawName}': '${named.name}' is a positional argument; usage: ${[...path, describeCommandUsage(declaration, declared)].join(" ")}`;
  }

  return token.inlineValue === true
    ? `unknown option '${raw}'`
    : `unknown option '${token.rawName}'${suggestOption(token.rawName, known)}`;
}

/**
 * What reading a command's tokens rests on.
 */
interface TokenContext {
  readonly declaration: ParsingCommandDeclaration;
  readonly declared: readonly ArgumentDeclaration[];
  readonly choices: LoadedChoices;
  readonly composed: Pick<ComposedProgram, "triggers" | "separators">;
  readonly path: CommandPath;
  readonly args: readonly string[];
  readonly known: ReadonlyMap<string, OptionDeclaration>;
  readonly runs: ReadonlySet<OptionDeclaration>;
  /**
   * The indexes of the arguments that are negative numbers.
   */
  readonly numbers: ReadonlySet<number>;
}

/**
 * What the tokens read so far yield.
 */
interface TokenReading {
  readonly given: Map<OptionDeclaration, unknown>;
  readonly runValues: Map<OptionDeclaration, unknown>;
  readonly positionals: string[];
  readonly spilled: { value: string; option: OptionDeclaration }[];
  readonly errors: CommandUsageError[];
  blocked: boolean;
  request?: OptionDeclaration;
  /**
   * The list option whose separate value, or a positional following it, was
   * read last, at `index`.
   */
  listed?: { option: OptionDeclaration; index: number } | undefined;
  lastNumber?: number;
}

/** @confined */
function readPositional(
  { value, index }: Extract<ParseToken, { kind: "positional" }>,
  reading: TokenReading,
): void {
  const { listed } = reading;

  reading.positionals.push(value);

  if (listed?.index !== index - 1) {
    return;
  }

  reading.spilled.push({ value, option: listed.option });

  reading.listed = { option: listed.option, index };
}

/** @confined */
function readOptionValue(
  option: OptionDeclaration,
  token: OptionToken,
  { choices, composed }: TokenContext,
  reading: TokenReading,
  target: Map<OptionDeclaration, unknown>,
): void {
  const { errors } = reading;

  if (option.type === "boolean") {
    return void target.set(option, true);
  }

  const flags = describeOptionFlags(option);

  if (token.value === undefined) {
    return void errors.push(
      new CommandUsageError(`option '${flags}' argument missing`),
    );
  }

  const items = parseUsageValue(
    {
      invalid(item) {
        return `option '${flags}' argument '${item}' is invalid.`;
      },
      separator: option.separator,
      choices: (
        choices.get(option) ??
        (isArray(option.choices) ? option.choices : undefined)
      ),
      parse: option.parse,
    },
    token.value,
    errors,
  );

  if (items === undefined) {
    return;
  }

  const previous = target.get(option);

  if (option.list && !token.inlineValue) {
    reading.listed = { option, index: token.index + 1 };
  }

  const value = option.list
    ? assemble(option.multiple && isArray(previous) && previous, items)
    : items[0];

  if (
    target === reading.runValues &&
    !option.multiple &&
    target.has(option) &&
    !agreesInRun(value, previous)
  ) {
    return void errors.push(disagreeingRunOption(flags, value, previous));
  }

  target.set(option, value);

  if (composed.triggers.has(option)) {
    reading.request ??= option;
  }
}

/** @confined */
function readOption(
  token: OptionToken,
  context: TokenContext,
  reading: TokenReading,
): void {
  const {
    declaration,
    composed: { triggers, separators },
    args,
    known,
  } = context;

  const isGroup = declaration.subcommands.length > 0;
  const option = known.get(token.name);
  const raw = args[token.index] ?? token.rawName;

  reading.listed = undefined;

  if (context.numbers.has(token.index)) {
    if (reading.lastNumber !== token.index) {
      reading.lastNumber = token.index;
      reading.positionals.push(raw);
    }

    return;
  }

  if (option !== undefined && separators.has(option)) {
    reading.errors.push(
      new CommandUsageError(
        `option '${token.rawName}' separates invocations, which resolve apart`,
      ),
    );

    reading.blocked = isGroup;

    return;
  }

  if (option?.type === "boolean" && triggers.has(option)) {
    reading.request ??= option;
    reading.runValues.set(option, true);

    return;
  }

  if (option === undefined || !isDeclaredFlag(option, token)) {
    reading.errors.push(
      new CommandUsageError(describeUnknownOption(token, raw, context)),
    );

    // @debt `CommandTokens.blocked` states an unknown option before any command name, yet a group's unknown option after its first positional sets it too
    reading.blocked = isGroup;

    return;
  }

  readOptionValue(
    option,
    token,
    context,
    reading,
    context.runs.has(option) ? reading.runValues : reading.given,
  );
}

function isRunOption(
  token: ParseToken,
  { known, runs }: TokenContext,
): boolean {
  const option = token.kind === "option" ? known.get(token.name) : undefined;

  return option !== undefined && runs.has(option);
}

/**
 * Parses one command's tokens in `args`, reading only run options once one asks
 * an extension to take over, wherever it stands; an unknown option, or a missing
 * or invalid value, adds a usage error to `errors`, one named after a positional
 * argument printing the command's usage line.
 *
 * @throws {TypeError} When two options, run ones included, share a name.
 * @observing
 */
export function parseCommandTokens(
  declaration: ParsingCommandDeclaration,
  {
    options,
    arguments: declared,
    choices,
    runOptions,
    composed,
    runValues,
    routing,
    path,
  }: {
    /**
     * The command's own options, layers' included.
     */
    options: readonly OptionDeclaration[];
    /**
     * The command's positional arguments, layers' included.
     */
    arguments: readonly ArgumentDeclaration[];
    choices: LoadedChoices;
    /**
     * The options every command of the path accepts.
     */
    runOptions: readonly OptionDeclaration[];
    /**
     * The options of extensions among `runOptions`.
     */
    composed: Pick<ComposedProgram, "options" | "triggers" | "separators">;
    /**
     * Collects the run options' values across the command path.
     */
    runValues: Map<OptionDeclaration, unknown>;
    /**
     * Whether parsing stops at the first positional argument, a subcommand name,
     * unless an unknown option comes first.
     */
    routing: boolean;
    /**
     * The command's names from the program's name, its own included, leading
     * its usage line.
     */
    path: CommandPath;
  },
  args: readonly string[],
  errors: CommandUsageError[],
): CommandTokens {
  const known = indexOptions(
    declaration,
    [...options, ...runOptions],
    composed.options,
  );

  const { tokens } = parseArgs({
    args: [...args],
    options: createParseConfig(known),
    strict: false,
    allowPositionals: true,
    tokens: true,
  });

  const context: TokenContext = {
    declaration,
    declared,
    choices,
    composed,
    path,
    args,
    known,
    runs: new Set(runOptions),
    numbers: declaration.subcommands.length > 0
      ? new Set()
      : findNegativeArguments(args, tokens, known),
  };

  const reading: TokenReading = {
    given: new Map(),
    runValues,
    positionals: [],
    spilled: [],
    errors,
    blocked: false,
  };

  const { given, positionals, spilled } = reading;

  for (const token of tokens) {
    if (
      token.kind === "option-terminator" ||
      (reading.request !== undefined && !isRunOption(token, context))
    ) {
      continue;
    }

    if (token.kind === "option") {
      readOption(token, context, reading);

      continue;
    }

    if (routing && !reading.blocked && positionals.length === 0) {
      return {
        candidate: {
          name: token.value,
          args: args.slice(token.index + 1),
        },
        given,
        positionals,
        spilled,
        blocked: false,
      };
    }

    readPositional(token, reading);
  }

  return defined({
    request: reading.request,
    given,
    positionals,
    spilled,
    blocked: reading.blocked,
  });
}
