import { isArray } from "@auaust/toolkit";
import { join } from "@auaust/toolkit/array";
import { capitalize } from "@auaust/toolkit/string";

import { isEntry } from "#core/utils/isEntry.ts";
import { isSource } from "#core/utils/isSource.ts";
import type { SourceList, SourceWalker } from "#core/apis";
import type {
  CommandEntry,
  CommandMemory,
  CommandPath,
  CommandSource,
  Origin,
  Step,
} from "#core/types";

type Expansion =
  | Step
  | {
      readonly kind: "list";
      readonly origin: Origin;
      readonly list: SourceList;
      /**
       * The source answering for one name instead of its list.
       */
      readonly finder?: CommandSource;
    };

/** @pure */
function fail(error: unknown, { label }: Origin, path: CommandPath): Step {
  return {
    kind: "failure",
    error: new Error(
      `${capitalize(label)} of '${join(path, " ")}' failed to load`,
      { cause: error },
    ),
  };
}

function rejectSource({ label }: Origin, path: CommandPath): Step {
  return {
    kind: "failure",
    error: new TypeError(
      `${capitalize(label)} of '${join(path, " ")}' loads neither a command, a list of commands nor a command source`,
    ),
  };
}

/**
 * The list `source` holds, answered by its finder when it has one.
 *
 * @pure
 */
function listSource(source: CommandSource, origin: Origin): Expansion {
  return {
    kind: "list",
    origin: {
      label: source.label === undefined
        ? origin.label
        : `the ${source.label} loader`,
      shadowable: origin.shadowable || source.shadowable,
      reserved: origin.reserved || source.reserved === true,
      key: source,
    },
    list: {
      at(index) {
        return index === 0 ? { value: source.commands } : undefined;
      },
    },
    ...(source.find !== undefined && { finder: source }),
  };
}

/**
 * Creates a walker of command sources, reading each source once for as long as
 * the memory given lives, through `track`.
 *
 * @pure
 */
export function createSourceWalker(
  { reader, found }: Pick<CommandMemory, "reader" | "found">,
  track: <Loaded>(load: () => Promise<Loaded>) => Promise<Loaded>,
): SourceWalker {
  /** @effectful */
  function ask(
    source: CommandSource,
    name: string,
  ): Promise<CommandEntry | undefined> {
    const answers = (
      found.get(source) ?? new Map<string, Promise<CommandEntry | undefined>>()
    );

    const pending = (
      answers.get(name) ??
      track(async () => {
        return source.find?.(name);
      })
    );

    answers.set(name, pending);
    found.set(source, answers);

    return pending;
  }

  /**
   * Reads one level of `source`, an error it meets becoming a failure step.
   *
   * @effectful
   */
  async function expand(
    source: unknown,
    origin: Origin,
    path: CommandPath,
  ): Promise<Expansion> {
    if (isEntry(source)) {
      return {
        kind: "entry",
        entry: source,
        origin,
      };
    }

    if (isSource(source)) {
      return listSource(source, origin);
    }

    try {
      const opened = await (isArray(source)
        ? reader.open(source)
        : track(() => {
            return reader.open(source);
          }));

      if (opened.kind === "list") {
        return {
          kind: "list",
          origin,
          list: opened.list,
        };
      }

      if (isEntry(opened.value) || isSource(opened.value)) {
        return await expand(opened.value, origin, path);
      }
    } catch (error) {
      return fail(error, origin, path);
    }

    return rejectSource(origin, path);
  }

  /**
   * Reads the entries of `source` in order, each only once asked for; a source
   * able to answer for `name` lists nothing.
   *
   * @effectful
   */
  async function* walk(
    source: unknown,
    from: Origin,
    path: CommandPath,
    name: string,
  ): AsyncGenerator<Step> {
    const expansion = await expand(source, from, path);

    if (expansion.kind !== "list") {
      return void (yield expansion);
    }

    const { origin, list, finder } = expansion;

    try {
      if (finder !== undefined) {
        const entry = await ask(finder, name);

        if (entry !== undefined) {
          yield {
            kind: "entry",
            entry,
            origin,
          };
        }

        return;
      }

      for (let index = 0; ; index += 1) {
        const child = await list.at(index);

        if (child === undefined) {
          return;
        }

        yield* walk(child.value, origin, path, name);
      }
    } catch (error) {
      yield fail(error, origin, path);
    }
  }

  /**
   * Reads every entry of `source`, siblings concurrently.
   *
   * @effectful
   */
  async function collect(
    source: unknown,
    from: Origin,
    path: CommandPath,
  ): Promise<readonly Step[]> {
    const expansion = await expand(source, from, path);

    if (expansion.kind !== "list") {
      return [expansion];
    }

    const { origin, list } = expansion;
    const pending: Promise<readonly Step[]>[] = [];

    try {
      for (let index = 0; ; index += 1) {
        const child = await list.at(index);

        if (child === undefined) {
          break;
        }

        pending.push(collect(child.value, origin, path));
      }
    } catch (error) {
      pending.push(Promise.resolve([fail(error, origin, path)]));
    }

    const steps = await Promise.all(pending);

    return steps.flat();
  }

  return {
    walk,
    collect,
  };
}
