import { freeze, isFunction } from "@auaust/toolkit";
import { assemble, flatMap, some } from "@auaust/toolkit/array";
import { get } from "@auaust/toolkit/object";

import {
  commandSource,
  type ExtensionDeclaration,
  type ExtensionSplit,
  type OptionDeclaration,
  type ProgramDeclaration,
} from "#declarations";
import { reservedKey } from "#engine/constants";
import { loadDeclarations } from "#engine/operations/loadDeclarations.ts";
import { isCommandEntry } from "#engine/utils/isCommandEntry.ts";
import { listNames } from "#engine/utils/listNames.ts";
import type {
  CommandMemory,
  ComposedProgram,
  ReservedSource,
  ResolutionSettings,
} from "#engine/types";

/**
 * Records in `owners` the names `commands` declare or mount, their declarer
 * being `declarer`.
 *
 * @throws {TypeError} When another declarer holds one of them.
 * @confined
 */
function claimNames(
  owners: Map<string, string>,
  commands: ExtensionDeclaration["commands"],
  declarer: string,
): void {
  for (const name of flatMap(commands.filter(isCommandEntry), listNames)) {
    const owner = owners.get(name) ?? declarer;

    if (owner !== declarer) {
      throw new TypeError(
        `The ${owner} and the ${declarer} both declare the ${name} command`,
      );
    }

    owners.set(name, declarer);
  }
}

/**
 * @throws {TypeError} When `extension` acts on an option it does not declare.
 */
function checkTriggers(
  { name, split, set, takeOver, wrap }: ExtensionDeclaration,
  options: readonly OptionDeclaration[],
): void {
  const triggers = assemble(
    split !== undefined && [split.option],
    set?.options,
    set?.debugOption !== undefined && [set.debugOption],
    takeOver?.options,
    wrap?.options,
  );

  for (const trigger of triggers) {
    if (!some(options, (option) => option.name === trigger)) {
      throw new TypeError(
        `The ${name} extension acts on the --${trigger} option, which it does not declare`,
      );
    }
  }
}

/**
 * @throws {TypeError} When `extension`, given at `index`, is none.
 */
function checkExtension(extension: unknown, index: number): void {
  if (get(extension, "kind") === "extension") {
    return;
  }

  const { inspect } = process.getBuiltinModule("node:util");

  throw new TypeError(
    `The run's extension at position ${index + 1} is no extension: ${inspect(extension, { depth: 0 })}`,
  );
}

/**
 * Records `declared`, the options of `extension`, by what each one does.
 *
 * @confined
 */
function recordOptions(
  extension: ExtensionDeclaration,
  declared: readonly OptionDeclaration[],
  {
    options,
    triggers,
    separators,
  }: {
    options: Map<OptionDeclaration, ExtensionDeclaration>;
    triggers: Set<OptionDeclaration>;
    separators: Map<OptionDeclaration, ExtensionSplit>;
  },
): void {
  for (const option of declared) {
    options.set(option, extension);

    if (extension.takeOver?.options.includes(option.name)) {
      triggers.add(option);
    }

    if (extension.split?.option === option.name) {
      separators.set(option, extension.split);
    }
  }
}

interface Composition {
  readonly extensions: ExtensionDeclaration[];
  readonly options: Map<OptionDeclaration, ExtensionDeclaration>;
  readonly triggers: Set<OptionDeclaration>;
  readonly separators: Map<OptionDeclaration, ExtensionSplit>;
  readonly sources: ReservedSource[];
  /**
   * The declarer of each command name.
   */
  readonly owners: Map<string, string>;
}

/**
 * Adds what `extension` declares to `composition`, once all of it is sound.
 *
 * @throws {TypeError} When it declares a command another declarer does, or acts
 * on an option it does not declare.
 * @throws {unknown} What its options fail to load with.
 */
async function composeExtension(
  extension: ExtensionDeclaration,
  composition: Composition,
  output: ResolutionSettings["output"],
  reader: CommandMemory["reader"],
): Promise<void> {
  const label = `${extension.name} extension`;
  const { commands } = extension;

  const loaded = await loadDeclarations(
    reader,
    {
      name: label,
      arguments: [],
      options: extension.options.map((source) => {
        return isFunction(source) ? () => source(output) : source;
      }),
    },
    [],
  );

  if (loaded.failures.options.length > 0) {
    throw loaded.failures.options[0];
  }

  checkTriggers(extension, loaded.options);

  claimNames(composition.owners, commands, label);

  composition.extensions.push(extension);

  recordOptions(extension, loaded.options, composition);

  if (commands.length > 0) {
    composition.sources.push(
      freeze<ReservedSource>({
        ...commandSource({ commands, label }),
        [reservedKey]: true,
      }),
    );
  }
}

/**
 * Adds to `program` what the extensions of its run declare, reading their options
 * through `reader`. One adds nothing, its error kept in `failures`, when it is no
 * extension, its options fail to load, or it declares a command another declarer
 * does or acts on an option it does not declare.
 */
export async function composeProgram(
  program: ProgramDeclaration,
  { output, extensions = [] }: ResolutionSettings,
  { reader }: Pick<CommandMemory, "reader">,
): Promise<ComposedProgram> {
  const { root } = program;

  const composition: Composition = {
    extensions: [],
    options: new Map(),
    triggers: new Set(),
    separators: new Map(),
    sources: [],
    owners: new Map(),
  };

  const failures: { position: number; error: unknown }[] = [];

  if (root.kind === "parsing") {
    claimNames(composition.owners, root.subcommands, `${root.name} program`);
  }

  for (const [index, extension] of extensions.entries()) {
    try {
      checkExtension(extension, index);

      await composeExtension(extension, composition, output, reader);
    } catch (error) {
      failures.push({ position: index + 1, error });
    }
  }

  const { sources, options, triggers, separators } = composition;

  const holdsCommands = root.kind === "parsing" && root.subcommands.length > 0;

  return {
    root: holdsCommands && sources.length > 0
      ? freeze({
          ...root,
          subcommands: freeze([...root.subcommands, ...sources]),
        })
      : root,
    extensions: composition.extensions,
    options,
    triggers,
    separators,
    failures,
  };
}
