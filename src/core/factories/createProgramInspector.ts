import { freeze } from "@auaust/toolkit/object";

import { createCommandLookup } from "#core/factories/createCommandLookup.ts";
import { loadChoices } from "#core/operations/loadChoices.ts";
import { loadDeclarations } from "#core/operations/loadDeclarations.ts";
import { rejectCommand } from "#core/operations/rejectCommand.ts";
import type { ProgramInspector } from "#core/apis";
import type {
  CommandMemory,
  ComposedProgram,
  ExtensionDeclaration,
} from "#core/types";

/**
 * Creates the inspector of `program`, run with `values` given to the options of
 * `extensions`, reading through `memory`.
 *
 * @confined
 */
export function createProgramInspector(
  { root, options }: ComposedProgram,
  {
    memory,
    extensions,
    values,
  }: {
    memory: CommandMemory;
    extensions: readonly ExtensionDeclaration[];
    values: Readonly<Record<string, unknown>>;
  },
): ProgramInspector {
  const { reader } = memory;
  const lookup = createCommandLookup(memory);

  return freeze({
    ...lookup,
    root,
    options: freeze([...options.keys()]),
    values,
    remark(command) {
      return extensions.flatMap((extension) => {
        return extension.remark?.(command) ?? [];
      });
    },
    /** @effectful */
    reject(declaration, name, location) {
      return rejectCommand(lookup, declaration, name, location);
    },
    /** @effectful */
    loadDeclarations(declaration, path) {
      return loadDeclarations(reader, declaration, path);
    },
    /** @effectful */
    loadChoices(declared, path) {
      return loadChoices(reader, declared, path);
    },
    load(lazy, path) {
      return reader.load(lazy, path);
    },
  } satisfies ProgramInspector);
}
