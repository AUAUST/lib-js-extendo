import { awaitAllSettled } from "@auaust/toolkit/async";

import { createEntryInspector } from "#engine/factories/createEntryInspector.ts";
import { createStepReader } from "#engine/factories/createStepReader.ts";
import { describeEntry } from "#engine/utils/describeEntry.ts";
import type {
  CommandDeclaration,
  CommandEntry,
  CommandLookup,
  CommandPath,
  ParsingCommandDeclaration,
  SubcommandListing,
  SubcommandMatch,
  UnavailableCommand,
} from "#declarations";
import type { CommandMemory, LoadTracker } from "#engine/types";

/**
 * Creates a lookup of the subcommands groups provide, reading each source
 * and loading each mount once for as long as `memory` lives, through
 * `track` when given.
 *
 * @pure
 */
export function createCommandLookup(
  memory: CommandMemory,
  track: LoadTracker = (load) => {
    return load();
  },
): CommandLookup {
  const reader = createStepReader(memory, track);
  const inspect = createEntryInspector(memory, track);

  /**
   * @throws {Error} When `entry` is an unavailable mount, naming its reason;
   * when its check or its declaration fails to load.
   * @effectful
   */
  async function declare(
    entry: CommandEntry,
    path: CommandPath,
  ): Promise<CommandDeclaration> {
    const inspected = await inspect(entry, path);

    if (inspected.kind === "unavailable") {
      throw new Error(
        `${describeEntry(entry, path)} is unavailable: ${inspected.command.reason}`,
      );
    }

    return inspected.command;
  }

  /** @effectful */
  async function find(
    group: ParsingCommandDeclaration,
    path: CommandPath,
    name: string,
  ): Promise<SubcommandMatch> {
    const { step, failure } = await reader.locate(group, path, name);

    if (step === undefined) {
      return failure === undefined
        ? { kind: "missing" }
        : { kind: "unresolved", failure };
    }

    if (failure !== undefined) {
      throw failure.error;
    }

    return { kind: "found", command: await declare(step.entry, path) };
  }

  /** @effectful */
  async function list(
    group: ParsingCommandDeclaration,
    path: CommandPath,
  ): Promise<SubcommandListing> {
    const {
      entries,
      repeats: [repeat],
      failures: unread,
    } = await reader.list(group, path);

    if (repeat !== undefined) {
      throw repeat.error;
    }

    const [declared, failures] = await awaitAllSettled(
      entries.map((entry) => {
        return inspect(entry, path);
      }),
    );

    const commands: CommandDeclaration[] = [];
    const unavailable: UnavailableCommand[] = [];

    for (const each of declared) {
      if (each.kind === "available") {
        commands.push(each.command);
      } else {
        unavailable.push(each.command);
      }
    }

    return {
      commands,
      unavailable,
      failures: [...unread, ...failures],
    };
  }

  return {
    find,
    list,
  };
}
