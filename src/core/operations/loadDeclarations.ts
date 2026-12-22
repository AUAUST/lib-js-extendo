import { get } from "@auaust/toolkit/object";

import type { SourceReader } from "#core/apis";
import type {
  ArgumentDeclaration,
  CommandPath,
  LoadedDeclarations,
  OptionDeclaration,
  ParsingCommandDeclaration,
} from "#core/types";

function isOption(value: unknown): value is OptionDeclaration {
  return get(value, "key") !== undefined && get(value, "name") !== undefined;
}

function isArgument(value: unknown): value is ArgumentDeclaration {
  return get(value, "list") !== undefined && get(value, "name") !== undefined;
}

async function gather<Declared>(
  reader: SourceReader,
  { name }: ParsingCommandDeclaration,
  sources: readonly unknown[],
  path: CommandPath,
  isDeclared: (value: unknown) => value is Declared,
  kind: string,
): Promise<{
  readonly values: readonly Declared[];
  readonly failures: readonly unknown[];
}> {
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
  declaration: ParsingCommandDeclaration,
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
