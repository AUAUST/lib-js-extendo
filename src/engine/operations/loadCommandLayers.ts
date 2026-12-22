import { loadChoices } from "#engine/operations/loadChoices.ts";
import { loadDeclarations } from "#engine/operations/loadDeclarations.ts";
import { splitSettled } from "#engine/utils/splitSettled.ts";
import type { CommandPath, ParsingCommandDeclaration } from "#declarations";
import type { SourceReader } from "#engine/apis";
import type { CommandLayers } from "#engine/types";

/**
 * Loads the options and arguments of `declaration` at `path`, and their choices;
 * a failing one contributes nothing, the first failure kept as `failure`, so a
 * request for the command's help still parses every other layer.
 */
export async function loadCommandLayers(
  declaration: ParsingCommandDeclaration,
  path: CommandPath,
  reader: SourceReader,
): Promise<CommandLayers> {
  const loaded = await loadDeclarations(reader, declaration, path);

  const choices = splitSettled(
    await Promise.allSettled(
      [...loaded.options, ...loaded.arguments].map(async (declared) => {
        return [declared, await loadChoices(reader, declared, path)] as const;
      }),
    ),
  );

  const failures = [
    ...loaded.failures.options,
    ...loaded.failures.arguments,
    ...choices.failures,
  ];

  return {
    options: loaded.options,
    arguments: loaded.arguments,
    choices: new Map(choices.values),
    ...(failures.length > 0 && {
      failure: { error: failures[0] },
    }),
  };
}
