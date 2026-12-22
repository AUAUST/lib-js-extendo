import type {
  CommandDeclaration,
  CommandEntry,
  CommandMount,
  CommandSource,
  ProgramDeclaration,
} from "#declarations";
import type { SourceReader } from "#engine/apis";
import type { ComposedProgram } from "#engine/types/ComposedProgram.ts";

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
