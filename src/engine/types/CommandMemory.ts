import type {
  CommandDeclaration,
  CommandEntry,
  CommandMount,
  CommandSource,
} from "#declarations";
import type { SourceReader } from "#engine/apis";

/**
 * What a run has read of its commands, which each of its invocations, their
 * suggestions and help share.
 */
export interface CommandMemory {
  readonly reader: SourceReader;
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
