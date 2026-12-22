import { isFunction } from "@auaust/toolkit";
import { join, partition } from "@auaust/toolkit/array";
import { freeze } from "@auaust/toolkit/object";

import { createStepReader } from "#core/factories/createStepReader.ts";
import { isCommand } from "#core/utils/isCommand.ts";
import { listNames } from "#core/utils/listNames.ts";
import { loadLazy } from "#core/utils/loadLazy.ts";
import { mergeCommandSources } from "#core/utils/mergeCommandSources.ts";
import { splitSettled } from "#core/utils/splitSettled.ts";
import type { CommandLookup } from "#core/apis";
import type {
  CommandDeclaration,
  CommandEntry,
  CommandMemory,
  CommandMount,
  CommandPath,
  Origin,
  ParsingCommandDeclaration,
  ProvidedEntry,
  ProvidedSource,
  Step,
  SubcommandListing,
  SubcommandMatch,
  UnavailableCommand,
} from "#core/types";

type DeclaredEntry =
  | { readonly kind: "available"; readonly command: CommandDeclaration }
  | { readonly kind: "unavailable"; readonly command: UnavailableCommand };

type Track = <Loaded>(load: () => Promise<Loaded>) => Promise<Loaded>;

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
    loaded = await loadLazy<unknown>({
      load() {
        return isFunction(mount.load) ? mount.load() : mount.load;
      },
    });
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
      name: entry.name,
      names: listNames(entry),
      label: entry.kind === "mount" ? entry.origin : origin.label,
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
  track: Track,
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
    const pending = (
      checked.get(mount) ??
      track(async () => {
        try {
          return await mount.check?.();
        } catch (error) {
          throw new Error(
            `${describeEntry(mount, path)} failed to check its availability from ${mount.origin}`,
            { cause: error },
          );
        }
      })
    );

    checked.set(mount, pending);

    return pending;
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

    const pending = (
      mounted.get(entry) ??
      track(() => {
        return loadMount(entry, path);
      })
    );

    mounted.set(entry, pending);

    return { kind: "available", command: await pending };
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
  { reader, checked, mounted, found }: CommandMemory,
  track: Track = (load) => {
    return load();
  },
): CommandLookup {
  const { locate, listSteps } = createStepReader({ reader, found }, track);
  const inspect = createEntryInspector({ checked, mounted }, track);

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

  /**
   * The subcommand of `group` at `path` named `name`, from the first source
   * providing it, loading each only once earlier ones miss; a shadowed command
   * yields with its aliases. After a failing loader, a miss is unresolved.
   *
   * @throws {Error} When a later source provides the name after a loader fails,
   * that loader's error; when the mount it matches is unavailable, naming
   * its reason, or fails.
   * @effectful
   */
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

  /**
   * Every subcommand of `group` at `path`, each name from the first source
   * providing it, reserved ones first yet listed last, with unavailable mounts
   * and failures apart, so one failing source hides no other.
   *
   * @throws {TypeError} When two sources that load provide one name, the later
   * not shadowable, or one source provides a name twice.
   * @effectful
   */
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

    const [last, first] = partition(merged, ({ entry }) => {
      return reserved.some((step) => {
        return step.kind === "entry" && step.entry === entry;
      });
    });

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
