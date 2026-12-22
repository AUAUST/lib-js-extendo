import { join, partition } from "@auaust/toolkit/array";
import { getOrSet } from "@auaust/toolkit/maplike";
import { freeze } from "@auaust/toolkit/object";

import { createStepReader } from "#engine/factories/createStepReader.ts";
import { isCommand } from "#engine/utils/isCommand.ts";
import { loadLazy } from "#engine/utils/loadLazy.ts";
import { mergeCommandSources } from "#engine/utils/mergeCommandSources.ts";
import { splitSettled } from "#engine/utils/splitSettled.ts";
import type {
  CommandDeclaration,
  CommandEntry,
  CommandLookup,
  CommandMount,
  CommandPath,
  ParsingCommandDeclaration,
  SubcommandListing,
  SubcommandMatch,
  UnavailableCommand,
} from "#declarations";
import type {
  CommandMemory,
  LoadTracker,
  Origin,
  ProvidedEntry,
  ProvidedSource,
  Step,
} from "#engine/types";

type DeclaredEntry =
  | { readonly kind: "available"; readonly command: CommandDeclaration }
  | { readonly kind: "unavailable"; readonly command: UnavailableCommand };

function describeEntry({ name }: CommandEntry, path: CommandPath) {
  return `The '${name}' command of '${join(path, " ")}'`;
}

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
 * Groups consecutive `steps` of one origin into the sources to merge.
 *
 * @pure
 */
function provideSteps(steps: readonly Step[]): ProvidedSource[] {
  const sources: {
    readonly origin: Origin;
    readonly shadowable: boolean;
    readonly entries: ProvidedEntry[];
  }[] = [];

  for (const step of steps) {
    if (step.kind === "failure") {
      continue;
    }

    const { entry, origin } = step;
    const last = sources.at(-1);

    const provided: ProvidedEntry = {
      entry,
      label: entry.kind === "mount" ? entry.origin : origin.label,
      reserved: origin.reserved,
    };

    if (last?.origin === origin) {
      last.entries.push(provided);
    } else {
      sources.push({
        origin,
        shadowable: origin.shadowable,
        entries: [provided],
      });
    }
  }

  return sources;
}

/**
 * Creates what tells whether an entry is available, checking and loading each
 * mount once for as long as the memory given lives, through `track`.
 *
 * @pure
 */
function createEntryInspector(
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
  const { locate, listSteps } = createStepReader(memory, track);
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
    const { step, failure } = await locate(group, path, name);

    if (step === undefined) {
      return { kind: failure === undefined ? "missing" : "unresolved" };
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
    const steps = await listSteps(group, path);

    const [reserved, others] = partition(steps, (step) => {
      return step.kind === "entry" && step.origin.reserved;
    });

    const merged = mergeCommandSources(
      provideSteps([...reserved, ...others]),
      path,
    );

    const [last, first] = partition(merged, (provided) => provided.reserved);

    const declared = splitSettled(
      await Promise.allSettled(
        [...first, ...last].map(({ entry }) => {
          return inspect(entry, path);
        }),
      ),
    );

    const commands: CommandDeclaration[] = [];
    const unavailable: UnavailableCommand[] = [];

    for (const each of declared.values) {
      if (each.kind === "available") {
        commands.push(each.command);
      } else {
        unavailable.push(each.command);
      }
    }

    return {
      commands,
      unavailable,
      failures: [
        ...steps.flatMap((step) => {
          return step.kind === "failure" ? [step.error] : [];
        }),
        ...declared.failures,
      ],
    };
  }

  return {
    find,
    list,
  };
}
