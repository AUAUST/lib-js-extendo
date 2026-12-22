import type { SourceReader } from "#core/apis";
import type { CommandDeclaration } from "#core/types/CommandDeclaration.ts";
import type { CommandEntry } from "#core/types/CommandEntry.ts";
import type { CommandMount } from "#core/types/CommandMount.ts";
import type { CommandSource } from "#core/types/CommandSource.ts";
import type { ComposedProgram } from "#core/types/ComposedProgram.ts";
import type { ProgramDeclaration } from "#core/types/ProgramDeclaration.ts";

/**
 * What a run has read of its commands, which each of its invocations, their
 * suggestions and help share.
 */
export interface CommandMemory {
  readonly reader: SourceReader;
  readonly composed: Map<ProgramDeclaration, Promise<ComposedProgram>>;
  readonly checked: Map<CommandMount, Promise<string | undefined>>;
  readonly mounted: Map<CommandMount, Promise<CommandDeclaration>>;
  /**
   * The answer of each source finding a command by name.
   */
  readonly found: Map<
    CommandSource,
    Map<string, Promise<CommandEntry | undefined>>
  >;
}
