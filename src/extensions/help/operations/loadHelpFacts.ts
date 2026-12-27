import { map } from "@auaust/toolkit/array";
import { awaitAll } from "@auaust/toolkit/async";
import { defined, freeze } from "@auaust/toolkit/object";

import { describeArgumentUsage, describeCommandUsage } from "#engine";
import { helpAnnotation } from "#extensions/help/declarers/helpAnnotation.ts";
import { describeDeclared } from "#extensions/help/operations/describeDeclared.ts";
import { describeHelpOptions } from "#extensions/help/operations/describeHelpOptions.ts";
import { loadHelpText } from "#extensions/help/operations/loadHelpText.ts";
import { recordHelpFailure } from "#extensions/help/utils/recordHelpFailure.ts";
import type {
  CommandDeclaration,
  CommandPath,
  OptionDeclaration,
} from "#declarations";
import type {
  HelpArgument,
  HelpFacts,
  HelpReading,
} from "#extensions/help/types";

interface LoadedFacts {
  readonly facts: HelpFacts;
  /**
   * The options the command declares, loaded.
   */
  readonly options: readonly OptionDeclaration[];
  readonly usage: string;
}

/**
 * Loads what help states of the command at `path`, `subcommands` being those it
 * lists, and its usage; a failing text, option or argument is recorded.
 */
export async function loadHelpFacts(
  {
    declaration,
    path,
  }: {
    readonly declaration: CommandDeclaration;
    readonly path: CommandPath;
  },
  subcommands: readonly CommandDeclaration[],
  context: Omit<HelpReading, "path">,
): Promise<LoadedFacts> {
  const { aliases } = declaration;
  const notes = helpAnnotation.read(declaration);
  const reading: HelpReading = { ...context, path };

  const texts = awaitAll([
    loadHelpText(declaration.description, reading, "description"),
    loadHelpText(notes.consider, reading, "consideration"),
    loadHelpText(notes.after, reading, "help"),
  ]);

  if (declaration.kind === "forwarding") {
    const [description, consider, after] = await texts;

    return {
      facts: freeze({
        ...defined({ description, consider }),
        aliases,
        arguments: freeze([]),
        options: freeze([]),
        subcommands: freeze([]),
        ...defined({ after }),
      }),
      options: [],
      usage: describeCommandUsage(declaration, []),
    };
  }

  const loaded = await reading.inspector.loadDeclarations(declaration, path);

  for (const kind of ["options", "arguments"] as const) {
    for (const error of loaded.failures[kind]) {
      recordHelpFailure(reading, kind, error);
    }
  }

  const [[description, consider, after], options, declared] = await awaitAll([
    texts,
    describeHelpOptions(
      loaded.options,
      [...loaded.options, ...reading.inspector.options],
      reading,
    ),
    awaitAll(
      loaded.arguments.map(async (argument): Promise<HelpArgument> => {
        return freeze({
          usage: describeArgumentUsage(argument),
          optional: argument.optional,
          variadic: argument.variadic,
          ...defined({
            separator: argument.separator,
            ...(await describeDeclared(argument, reading)),
          }),
        });
      }),
    ),
  ]);

  return {
    facts: freeze(
      defined({
        description,
        consider,
        aliases,
        arguments: freeze(declared),
        options: freeze(options),
        subcommands: freeze(
          map(subcommands, (subcommand) => {
            return subcommand.name;
          }),
        ),
        after,
      }),
    ),
    options: loaded.options,
    usage: describeCommandUsage(declaration, loaded.arguments),
  };
}
