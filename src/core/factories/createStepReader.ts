import { isArray } from "@auaust/toolkit";
import { join, partition } from "@auaust/toolkit/array";
import { defined, get } from "@auaust/toolkit/object";
import { capitalize } from "@auaust/toolkit/string";

import { isEntry } from "#core/utils/isEntry.ts";
import { listNames } from "#core/utils/listNames.ts";
import type { SourceList, StepReader } from "#core/apis";
import type {
  CommandEntry,
  CommandMemory,
  CommandPath,
  CommandSource,
  Origin,
  ParsingCommandDeclaration,
  ProvidedStep,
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

const declaredOrigin: Origin = {
  label: "the declared commands",
  shadowable: false,
  reserved: false,
  key: undefined,
};

function isSource(value: unknown): value is CommandSource {
  return (
    get(value, "kind") === "source" && get(value, "commands") !== undefined
  );
}

function isReserved(source: unknown): boolean {
  return isSource(source) && source.reserved === true;
}

/**
 * Creates a reader of command groups, reading each source once for as long as
 * the memory given lives, through `track`.
 *
 * @pure
 */
export function createStepReader(
  { reader, found }: Pick<CommandMemory, "reader" | "found">,
  track: <Loaded>(load: () => Promise<Loaded>) => Promise<Loaded>,
): StepReader {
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

    return {
      kind: "failure",
      error: new TypeError(
        `${capitalize(origin.label)} of '${join(path, " ")}' loads neither a command, a list of commands nor a command source`,
      ),
    };
  }

  /**
   * Reads the entries of `expansion` in order, each only once asked for; with
   * `name`, a source able to answer for it lists nothing.
   *
   * @effectful
   */
  async function* walk(
    expansion: Expansion,
    path: CommandPath,
    name: string,
  ): AsyncGenerator<Step> {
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

        yield* walk(await expand(child.value, origin, path), path, name);
      }
    } catch (error) {
      yield fail(error, origin, path);
    }
  }

  /**
   * Reads every entry of `expansion`, siblings concurrently.
   *
   * @effectful
   */
  async function collect(
    expansion: Expansion,
    path: CommandPath,
  ): Promise<readonly Step[]> {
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

        pending.push(
          expand(child.value, origin, path).then((expanded) => {
            return collect(expanded, path);
          }),
        );
      }
    } catch (error) {
      pending.push(Promise.resolve([fail(error, origin, path)]));
    }

    const steps = await Promise.all(pending);

    return steps.flat();
  }

  /** @pure */
  function describePosition(source: unknown, index: number): Origin {
    return isEntry(source)
      ? declaredOrigin
      : {
          label: `the loader at position ${index + 1}`,
          shadowable: false,
          reserved: false,
          key: source,
        };
  }

  /**
   * The first entry of `group` at `path` named `name`, a shadowed command
   * yielding with its aliases, and the first failure met before it, reserved
   * sources read first.
   *
   * @effectful
   */
  async function locate(
    group: ParsingCommandDeclaration,
    path: CommandPath,
    name: string,
  ): Promise<{
    readonly step?: ProvidedStep;
    readonly failure?: { readonly error: unknown };
  }> {
    let failure: { readonly error: unknown } | undefined;

    const [reserved, others] = partition(
      [...group.subcommands.entries()],
      ([, source]) => isReserved(source),
    );

    for (const [index, source] of [...reserved, ...others]) {
      if (isEntry(source)) {
        if (listNames(source).includes(name)) {
          return {
            step: {
              kind: "entry",
              entry: source,
              origin: declaredOrigin,
            },
            ...defined({ failure }),
          };
        }

        continue;
      }

      const expansion = await expand(
        source,
        describePosition(source, index),
        path,
      );

      for await (const step of walk(expansion, path, name)) {
        if (step.kind === "failure") {
          failure ??= { error: step.error };

          continue;
        }

        const { entry, origin } = step;

        if (!listNames(entry).includes(name)) {
          continue;
        }

        if (origin.shadowable && entry.name !== name) {
          const owner = await locate(group, path, entry.name);

          if (owner.step?.origin.key !== origin.key) {
            continue;
          }
        }

        return { step, ...defined({ failure }) };
      }
    }

    return defined({ failure });
  }

  /** @effectful */
  async function listSteps(
    group: ParsingCommandDeclaration,
    path: CommandPath,
  ): Promise<readonly Step[]> {
    const steps = await Promise.all(
      group.subcommands.map(async (source, index) => {
        return collect(
          await expand(source, describePosition(source, index), path),
          path,
        );
      }),
    );

    return steps.flat();
  }

  return {
    locate,
    listSteps,
  };
}
