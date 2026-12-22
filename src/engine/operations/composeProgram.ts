import { isFunction } from "@auaust/toolkit";
import { assemble } from "@auaust/toolkit/array";
import { getOrSet } from "@auaust/toolkit/maplike";
import { freeze } from "@auaust/toolkit/object";

import {
  commandSource,
  type ExtensionDeclaration,
  type ExtensionSplit,
  type OptionDeclaration,
  type ParsingCommandDeclaration,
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
import type { Output } from "#scenarios";

function toGroup(
  { name, options, commands }: ExtensionDeclaration,
  output: Pick<Output, "scenarios">,
): ParsingCommandDeclaration {
  return freeze({
    kind: "parsing",
    name: `${name} extension`,
    aliases: freeze([]),
    annotations: freeze([]),
    arguments: freeze([]),
    options: freeze(
      options.map((source) => {
        return isFunction(source) ? () => source(output) : source;
      }),
    ),
    subcommands: commands,
  });
}

/**
 * Records in `owners` the names `group` declares or mounts, their declarer
 * being `declarer`.
 *
 * @throws {TypeError} When another declarer holds one of them.
 * @confined
 */
function claimNames(
  owners: Map<string, string>,
  group: ParsingCommandDeclaration,
  declarer: string,
): void {
  for (const name of group.subcommands
    .filter(isCommandEntry)
    .flatMap(listNames)) {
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
    if (!options.some((option) => option.name === trigger)) {
      throw new TypeError(
        `The ${name} extension acts on the --${trigger} option, which it does not declare`,
      );
    }
  }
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

async function compose(
  program: ProgramDeclaration,
  { output, extensions = [] }: ResolutionSettings,
  { reader }: CommandMemory,
): Promise<ComposedProgram> {
  const { root } = program;
  const options = new Map<OptionDeclaration, ExtensionDeclaration>();
  const triggers = new Set<OptionDeclaration>();
  const separators = new Map<OptionDeclaration, ExtensionSplit>();
  const sources: ReservedSource[] = [];
  const owners = new Map<string, string>();

  if (root.kind === "parsing") {
    claimNames(owners, root, `${root.name} program`);
  }

  for (const extension of extensions) {
    const group = toGroup(extension, output);

    const loaded = await loadDeclarations(reader, group, freeze([]));

    if (loaded.failures.options.length > 0) {
      throw loaded.failures.options[0];
    }

    checkTriggers(extension, loaded.options);

    recordOptions(extension, loaded.options, {
      options,
      triggers,
      separators,
    });

    if (group.subcommands.length === 0) {
      continue;
    }

    claimNames(owners, group, group.name);

    sources.push(
      freeze<ReservedSource>({
        ...commandSource({ commands: group.subcommands, label: group.name }),
        [reservedKey]: true,
      }),
    );
  }

  const holdsCommands = root.kind === "parsing" && root.subcommands.length > 0;

  return {
    root: holdsCommands && sources.length > 0
      ? freeze({
          ...root,
          subcommands: freeze([...root.subcommands, ...sources]),
        })
      : root,
    options,
    triggers,
    separators,
  };
}

/**
 * Adds to `program` what the extensions of its run declare, once for as long
 * as `memory` lives.
 *
 * @throws {TypeError} When two extensions, or one and the program's root, declare
 * one command; when one acts on an option it does not declare.
 * @throws {unknown} What an extension's options fail to load with.
 */
export function composeProgram(
  program: ProgramDeclaration,
  settings: ResolutionSettings,
  memory: CommandMemory,
): Promise<ComposedProgram> {
  return getOrSet(memory.composed, program, () => {
    return compose(program, settings, memory);
  });
}
