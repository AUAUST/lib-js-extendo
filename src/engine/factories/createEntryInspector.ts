import { getOrSet } from "@auaust/toolkit/maplike";
import { freeze } from "@auaust/toolkit/object";

import {
  isCommand,
  type CommandDeclaration,
  type CommandEntry,
  type CommandMount,
  type CommandPath,
} from "#declarations";
import { describeEntry } from "#engine/utils/describeEntry.ts";
import { loadLazy } from "#engine/utils/loadLazy.ts";
import type { CommandMemory, DeclaredEntry, LoadTracker } from "#engine/types";

/**
 * Loads the declaration `mount`, a subcommand of the group at `path`, mounts
 * under its name and aliases.
 *
 * @throws {Error} When its loader fails, its error as the cause.
 * @throws {TypeError} When it loads no command.
 */
async function loadMount(
  mount: CommandMount,
  path: CommandPath,
): Promise<CommandDeclaration> {
  const described = describeEntry(mount, path);

  let loaded: unknown;

  try {
    loaded = await loadLazy(mount.load);
  } catch (error) {
    throw new Error(`${described} failed to load from ${mount.origin}`, {
      cause: error,
    });
  }

  if (!isCommand(loaded)) {
    throw new TypeError(`${described} loads no command from ${mount.origin}`);
  }

  return freeze({
    ...loaded,
    name: mount.name,
    aliases: mount.aliases,
    annotations: freeze([...loaded.annotations, ...mount.annotations]),
  });
}

/**
 * Creates what tells whether an entry is available, checking and loading each
 * mount once for as long as the memory given lives, through `track`.
 *
 * @pure
 */
export function createEntryInspector(
  { checked, mounted }: Pick<CommandMemory, "checked" | "mounted">,
  track: LoadTracker,
): (entry: CommandEntry, path: CommandPath) => Promise<DeclaredEntry> {
  /**
   * The reason `mount` is unavailable, or `undefined` when it is available.
   *
   * @throws {Error} When its check fails, its error as the cause.
   * @effectful
   */
  function check(
    mount: CommandMount,
    path: CommandPath,
  ): Promise<string | undefined> {
    return getOrSet(checked, mount, () => {
      return track(async () => {
        try {
          return await mount.check?.();
        } catch (error) {
          throw new Error(
            `${describeEntry(mount, path)} failed to check its availability from ${mount.origin}`,
            { cause: error },
          );
        }
      });
    });
  }

  /** @effectful */
  async function inspect(
    entry: CommandEntry,
    path: CommandPath,
  ): Promise<DeclaredEntry> {
    if (entry.kind !== "mount") {
      return { kind: "available", command: entry };
    }

    const reason = await check(entry, path);

    if (reason !== undefined) {
      return {
        kind: "unavailable",
        command: freeze({
          name: entry.name,
          aliases: entry.aliases,
          reason,
        }),
      };
    }

    const command = await getOrSet(mounted, entry, () => {
      return track(() => {
        return loadMount(entry, path);
      });
    });

    return { kind: "available", command };
  }

  return inspect;
}
