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

/** @confined */
function indexOptions(
  declaration: ParsingCommandDeclaration,
  options: readonly OptionDeclaration[],
  owners: ComposedProgram["options"],
): ReadonlyMap<string, OptionDeclaration> {
  const known = new Map<string, OptionDeclaration>();

  for (const option of options) {
    const earlier = known.get(option.name);

    if (earlier !== undefined) {
      const owner = owners.get(option);
      const other = owners.get(earlier);

      if (owner !== undefined) {
        const declarer = other === undefined
          ? `${declaration.name} command`
          : `${other.name} extension`;

        throw new TypeError(
          `The ${declarer} and the ${owner.name} extension both declare the --${option.name} option`,
        );
      }

      throw new TypeError(
        `The ${declaration.name} command declares the --${option.name} option twice`,
      );
    }

    known.set(option.name, option);
  }

  return known;
}

type ParseToken = NonNullable<ReturnType<typeof parseArgs>["tokens"]>[number];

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
  token: Extract<ParseToken, { kind: "option" }>,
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
  token: Extract<ParseToken, { kind: "option" }>,
  raw: string,
  declaration: ParsingCommandDeclaration,
  {
    declared,
    known,
    path,
  }: {
    declared: readonly ArgumentDeclaration[];
    known: ReadonlyMap<string, OptionDeclaration>;
    path: CommandPath;
  },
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
    composed: { options: owners, triggers, separators },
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
  const runs = new Set(runOptions);
  const known = indexOptions(declaration, [...options, ...runOptions], owners);
  const isGroup = declaration.subcommands.length > 0;
  const given = new Map<OptionDeclaration, unknown>();
  const positionals: string[] = [];
  const spilled: { value: string; option: OptionDeclaration }[] = [];

  let blocked = false;
  let request: CommandTokens["request"];
  let listed: { option: OptionDeclaration; index: number } | undefined;

  const { tokens } = parseArgs({
    args: [...args],
    options: createParseConfig(known),
    strict: false,
    allowPositionals: true,
    tokens: true,
  });

  const numbers = isGroup
    ? new Set<number>()
    : findNegativeArguments(args, tokens, known);

  let lastNumber: number | undefined;

  for (const token of tokens) {
    if (token.kind === "option-terminator") {
      continue;
    }

    const option = token.kind === "option" ? known.get(token.name) : undefined;

    if (request !== undefined && (option === undefined || !runs.has(option))) {
      continue;
    }

    if (token.kind === "positional") {
      if (routing && !blocked && positionals.length === 0) {
        return {
          candidate: {
            name: token.value,
            args: args.slice(token.index + 1),
          },
          given,
          positionals,
          spilled,
          blocked,
        };
      }

      positionals.push(token.value);

      if (listed?.index === token.index - 1) {
        spilled.push({ value: token.value, option: listed.option });

        listed = { option: listed.option, index: token.index };
      }

      continue;
    }

    listed = undefined;

    if (numbers.has(token.index)) {
      if (lastNumber !== token.index) {
        lastNumber = token.index;
        positionals.push(args[token.index] ?? token.rawName);
      }

      continue;
    }

    if (option !== undefined && separators.has(option)) {
      errors.push(
        new CommandUsageError(
          `option '${token.rawName}' separates invocations, which resolve apart`,
        ),
      );

      blocked = isGroup;

      continue;
    }

    if (option?.type === "boolean" && triggers.has(option)) {
      request ??= option;
      runValues.set(option, true);

      continue;
    }

    if (option === undefined || !isDeclaredFlag(option, token)) {
      const raw = args[token.index] ?? token.rawName;

      errors.push(
        new CommandUsageError(
          describeUnknownOption(token, raw, declaration, {
            declared,
            known,
            path,
          }),
        ),
      );

      // @debt `CommandTokens.blocked` states an unknown option before any command name, yet a group's unknown option after its first positional sets it too
      blocked = isGroup;

      continue;
    }

    const target = runs.has(option) ? runValues : given;

    if (option.type === "boolean") {
      target.set(option, true);

      continue;
    }

    const flags = describeOptionFlags(option);

    if (token.value === undefined) {
      errors.push(new CommandUsageError(`option '${flags}' argument missing`));

      continue;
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
      continue;
    }

    const previous = target.get(option);

    if (option.list && !token.inlineValue) {
      listed = { option, index: token.index + 1 };
    }

    const value = option.list
      ? assemble(option.multiple && isArray(previous) && previous, items)
      : items[0];

    if (
      target === runValues &&
      !option.multiple &&
      target.has(option) &&
      !agreesInRun(value, previous)
    ) {
      errors.push(disagreeingRunOption(flags, value, previous));

      continue;
    }

    target.set(option, value);

    if (triggers.has(option)) {
      request ??= option;
    }
  }

  return defined({
    request,
    given,
    positionals,
    spilled,
    blocked,
  });
}
