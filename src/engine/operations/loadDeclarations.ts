import { get } from "@auaust/toolkit/object";

import type {
  ArgumentDeclaration,
  CommandPath,
  LoadedDeclarations,
  OptionDeclaration,
  ParsingCommandDeclaration,
} from "#declarations";
import type { SourceReader } from "#engine/apis";
import type { Gathered } from "#engine/types";

function isOption(value: unknown): value is OptionDeclaration {
  return get(value, "kind") === "option";
}

function isArgument(value: unknown): value is ArgumentDeclaration {
  return get(value, "kind") === "argument";
}

async function gather<Declared>(
  reader: SourceReader,
  { name }: Pick<ParsingCommandDeclaration, "name">,
  sources: readonly unknown[],
  path: CommandPath,
  isDeclared: (value: unknown) => value is Declared,
  kind: string,
): Promise<Gathered<Declared>> {
  if (sources.every(isDeclared)) {
    return { values: sources, failures: [] };
  }

  const { values, failures } = await reader.gather(sources, path);

  const kept = values.filter(isDeclared);

  return {
    values: kept,
    failures: kept.length === values.length
      ? failures
      : [
          ...failures,
          new TypeError(
            `The ${kind}s of the ${name} command load a value that is no ${kind}`,
          ),
        ],
  };
}

/**
 * Loads every option and argument `declaration` declares at `path`, in order,
 * the errors of those failing to load apart.
 */
export async function loadDeclarations(
  reader: SourceReader,
  declaration: Pick<
    ParsingCommandDeclaration,
    "name" | "options" | "arguments"
  >,
  path: CommandPath,
): Promise<LoadedDeclarations> {
  const [options, declared] = await Promise.all([
    gather(reader, declaration, declaration.options, path, isOption, "option"),
    gather(
      reader,
      declaration,
      declaration.arguments,
      path,
      isArgument,
      "argument",
    ),
  ]);

  return {
    options: options.values,
    arguments: declared.values,
    failures: { options: options.failures, arguments: declared.failures },
  };
}
