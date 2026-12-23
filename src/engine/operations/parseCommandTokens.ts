import { isArray } from "@auaust/toolkit";
import { assemble } from "@auaust/toolkit/array";

import {
  CommandUsageError,
  type ArgumentDeclaration,
  type CommandPath,
  type OptionDeclaration,
  type ParsingCommandDeclaration,
} from "#declarations";
import { tokenizeArguments } from "#engine/operations/tokenizeArguments.ts";
import { agreesInRun } from "#engine/utils/agreesInRun.ts";
import { describeCommandUsage } from "#engine/utils/describeCommandUsage.ts";
import { describeOptionFlags } from "#engine/utils/describeOptionFlags.ts";
import { disagreeingRunOption } from "#engine/utils/disagreeingRunOption.ts";
import { indexOptions } from "#engine/utils/indexOptions.ts";
import { parseUsageValue } from "#engine/utils/parseUsageValue.ts";
import type {
  CommandTokens,
  ComposedProgram,
  LoadedChoices,
  Misspellings,
  ParseToken,
} from "#engine/types";

const negativeNumber = /^-(?:\d+|\d*\.\d+)(?:e[+-]?\d+)?$/u;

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

/**
 * Adds the usage error of an unknown option, noting the flags its suggestion
 * chooses from.
 *
 * @confined
 */
function rejectOption(
  { name, rawName, inlineValue }: OptionToken,
  raw: string,
  { declaration, declared, known, path }: TokenContext,
  { errors, misspelled }: TokenReading,
): void {
  const isLong = rawName.startsWith("--");

  if (isLong && declared.some((argument) => argument.name === name)) {
    return void errors.push(
      new CommandUsageError(
        `unknown option '${rawName}': '${name}' is a positional argument; usage: ${[...path, describeCommandUsage(declaration, declared)].join(" ")}`,
      ),
    );
  }

  const error = new CommandUsageError(
    `unknown option '${inlineValue === true ? raw : rawName}'`,
  );

  errors.push(error);

  if (isLong && inlineValue !== true) {
    misspelled.set(error, {
      name: rawName,
      candidates: [...known.keys()].map((flag) => `--${flag}`),
    });
  }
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
  readonly misspelled: Misspellings;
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
    composed: { triggers, separators },
    args,
    known,
  } = context;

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

    reading.blocked = true;

    return;
  }

  if (option?.type === "boolean" && triggers.has(option)) {
    reading.request ??= option;
    reading.runValues.set(option, true);

    return;
  }

  if (option === undefined || !isDeclaredFlag(option, token)) {
    rejectOption(token, raw, context, reading);

    reading.blocked = true;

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
 * Reads the run options in `args`, given to a command no declaration describes,
 * but those acting in place of a command.
 *
 * @observing
 */
function readUndeclared(
  args: readonly string[],
  context: TokenContext,
  reading: TokenReading,
): void {
  const { triggers, separators } = context.composed;

  const known = new Map(
    [...context.known].filter(([, option]) => {
      return (
        context.runs.has(option) &&
        !triggers.has(option) &&
        !separators.has(option)
      );
    }),
  );

  for (const token of tokenizeArguments(args, known)) {
    if (token.kind === "option" && known.has(token.name)) {
      readOption(
        token,
        {
          ...context,
          args,
          known,
        },
        reading,
      );
    }
  }
}

/**
 * Parses one command's tokens in `args`, a group's up to the first name that
 * may route, reading only run options once one asks an extension to take over,
 * wherever it stands; adds a usage error to `errors` for each unknown option and
 * each missing or invalid value.
 *
 * @throws {TypeError} When two options, run ones included, share a name or a
 * short flag; when two of the command's own, or two run ones, share a key.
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
    misspelled,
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
     * Collects the usage errors a suggestion may complete.
     */
    misspelled: Misspellings;
    /**
     * The command's names from the program's name, its own included, leading
     * its usage line.
     */
    path: CommandPath;
  },
  args: readonly string[],
  errors: CommandUsageError[],
): CommandTokens {
  const isGroup = declaration.subcommands.length > 0;

  const known = indexOptions(
    declaration,
    [...options, ...runOptions],
    composed.options,
  );

  const tokens = tokenizeArguments(args, known);

  const context: TokenContext = {
    declaration,
    declared,
    choices,
    composed,
    path,
    args,
    known,
    runs: new Set(runOptions),
    numbers: isGroup ? new Set() : findNegativeArguments(args, tokens, known),
  };

  const reading: TokenReading = {
    given: new Map(),
    runValues,
    positionals: [],
    spilled: [],
    errors,
    misspelled,
    blocked: false,
  };

  /** @confined */
  function read(rest: readonly ParseToken[], routing: boolean): CommandTokens {
    for (const [position, token] of rest.entries()) {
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

      if (routing && !reading.blocked) {
        const following = args.slice(token.index + 1);

        return {
          ...reading,
          candidate: {
            name: token.value,
            args: following,
            readOn() {
              if (declaration.action !== undefined) {
                return read(rest.slice(position), false);
              }

              readPositional(token, reading);
              readUndeclared(following, context, reading);

              return { ...reading, blocked: false };
            },
          },
        };
      }

      readPositional(token, reading);
    }

    return reading;
  }

  return read(tokens, isGroup);
}
