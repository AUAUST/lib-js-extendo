import { awaitAll } from "@auaust/toolkit/async";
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

interface DeclaredByKind {
  readonly option: OptionDeclaration;
  readonly argument: ArgumentDeclaration;
}

async function gather<Kind extends keyof DeclaredByKind>(
  reader: SourceReader,
  { name }: Pick<ParsingCommandDeclaration, "name">,
  sources: readonly unknown[],
  path: CommandPath,
  kind: Kind,
): Promise<Gathered<DeclaredByKind[Kind]>> {
  function isDeclared(value: unknown): value is DeclaredByKind[Kind] {
    return get(value, "kind") === kind;
  }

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
  const [options, declared] = await awaitAll([
    gather(reader, declaration, declaration.options, path, "option"),
    gather(reader, declaration, declaration.arguments, path, "argument"),
  ]);

  return {
    options: options.values,
    arguments: declared.values,
    failures: { options: options.failures, arguments: declared.failures },
  };
}
