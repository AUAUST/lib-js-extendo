import { isArray } from "@auaust/toolkit";
import { flat, includes, join } from "@auaust/toolkit/array";
import { awaitAll } from "@auaust/toolkit/async";
import { getOrSet } from "@auaust/toolkit/maplike";
import { capitalize } from "@auaust/toolkit/string";

import { isCommandEntry } from "#engine/utils/isCommandEntry.ts";
import { isCommandSource } from "#engine/utils/isCommandSource.ts";
import { listNames } from "#engine/utils/listNames.ts";
import type { CommandEntry, CommandPath, CommandSource } from "#declarations";
import type { SourceWalker } from "#engine/apis";
import type { CommandMemory, LoadTracker, Origin, Step } from "#engine/types";

type Expansion =
  | Step
  | {
      readonly kind: "list";
      readonly origin: Origin;
      readonly list: readonly unknown[];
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
 * What `answer`, the one the finder at `origin` gives for `name`, yields.
 *
 * @pure
 */
function readAnswer(
  answer: unknown,
  origin: Origin,
  path: CommandPath,
  name: string,
): Step {
  if (isCommandEntry(answer) && includes(listNames(answer), name)) {
    return {
      kind: "entry",
      entry: answer,
      origin,
    };
  }

  const found = isCommandEntry(answer)
    ? `finds the '${answer.name}' command`
    : "finds a value that is no command";

  return {
    kind: "failure",
    error: new TypeError(
      `${capitalize(origin.label)} of '${join(path, " ")}' ${found} for '${name}'`,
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
      reserved: origin.reserved,
      key: source,
    },
    list: [source.commands],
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
  track: LoadTracker,
): SourceWalker {
  /** @effectful */
  function ask(
    source: CommandSource,
    name: string,
  ): Promise<CommandEntry | undefined> {
    const answers = getOrSet(found, source, () => {
      return new Map();
    });

    return getOrSet(answers, name, () => {
      return track(async () => {
        return source.find?.(name);
      });
    });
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
    if (isCommandEntry(source)) {
      return {
        kind: "entry",
        entry: source,
        origin,
      };
    }

    if (isCommandSource(source)) {
      return listSource(source, origin);
    }

    try {
      const value = isArray(source)
        ? source
        : await track(() => {
            return reader.load(source);
          });

      if (isArray(value)) {
        return {
          kind: "list",
          origin,
          list: value,
        };
      }

      if (isCommandEntry(value) || isCommandSource(value)) {
        return await expand(value, origin, path);
      }
    } catch (error) {
      return fail(error, origin, path);
    }

    return rejectSource(origin, path);
  }

  /** @effectful */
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

    if (finder === undefined) {
      for (const child of list) {
        yield* walk(child, origin, path, name);
      }

      return;
    }

    try {
      const entry = await ask(finder, name);

      if (entry !== undefined) {
        yield readAnswer(entry, origin, path, name);
      }
    } catch (error) {
      yield fail(error, origin, path);
    }
  }

  /** @effectful */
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

    const steps = await awaitAll(
      list.map((child) => {
        return collect(child, origin, path);
      }),
    );

    return flat(steps);
  }

  return {
    walk,
    collect,
  };
}
