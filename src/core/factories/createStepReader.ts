import { partition } from "@auaust/toolkit/array";
import { defined } from "@auaust/toolkit/object";

import { createSourceWalker } from "#core/factories/createSourceWalker.ts";
import { isCommandEntry } from "#core/utils/isCommandEntry.ts";
import { isReservedSource } from "#core/utils/isReservedSource.ts";
import { listNames } from "#core/utils/listNames.ts";
import type { StepReader } from "#core/apis";
import type {
  CommandMemory,
  CommandPath,
  LoadTracker,
  Origin,
  ParsingCommandDeclaration,
  ProvidedStep,
  Step,
} from "#core/types";

const declaredOrigin: Origin = {
  label: "the declared commands",
  shadowable: false,
  reserved: false,
  key: undefined,
};

/** @pure */
function describePosition(source: unknown, index: number): Origin {
  return isCommandEntry(source)
    ? declaredOrigin
    : {
        label: `the loader at position ${index + 1}`,
        shadowable: false,
        reserved: isReservedSource(source),
        key: source,
      };
}

/**
 * Creates a reader of command groups, reading each source once for as long as
 * the memory given lives, through `track`.
 *
 * @pure
 */
export function createStepReader(
  { reader, found }: Pick<CommandMemory, "reader" | "found">,
  track: LoadTracker,
): StepReader {
  const { walk, collect } = createSourceWalker({ reader, found }, track);

  /**
   * Reads the entries of `group` at `path` named `name` and the failures met
   * between them, each only once asked for, reserved sources first.
   *
   * @effectful
   */
  async function* readNamed(
    group: ParsingCommandDeclaration,
    path: CommandPath,
    name: string,
  ): AsyncGenerator<Step> {
    const [reserved, others] = partition(
      [...group.subcommands.entries()],
      ([, source]) => isReservedSource(source),
    );

    for (const [index, source] of [...reserved, ...others]) {
      const origin = describePosition(source, index);

      for await (const step of walk(source, origin, path, name)) {
        if (step.kind === "failure" || listNames(step.entry).includes(name)) {
          yield step;
        }
      }
    }
  }

  /**
   * Whether the command `step` reaches by its alias `name` yields to another
   * source providing its own name.
   *
   * @effectful
   */
  async function isShadowed(
    { entry, origin }: ProvidedStep,
    group: ParsingCommandDeclaration,
    path: CommandPath,
    name: string,
  ): Promise<boolean> {
    if (!origin.shadowable || entry.name === name) {
      return false;
    }

    const owner = await locate(group, path, entry.name);

    return owner.step?.origin.key !== origin.key;
  }

  /** @effectful */
  async function locate(
    group: ParsingCommandDeclaration,
    path: CommandPath,
    name: string,
  ): ReturnType<StepReader["locate"]> {
    let failure: { readonly error: unknown } | undefined;

    for await (const step of readNamed(group, path, name)) {
      if (step.kind === "failure") {
        failure ??= { error: step.error };
      } else if (!(await isShadowed(step, group, path, name))) {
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
      group.subcommands.map((source, index) => {
        return collect(source, describePosition(source, index), path);
      }),
    );

    return steps.flat();
  }

  return {
    locate,
    listSteps,
  };
}
