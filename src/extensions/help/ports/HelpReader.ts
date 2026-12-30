import type {
  CommandDeclaration,
  ProgramInspector,
  TakeOverRequest,
} from "#declarations";
import type { DataEntry, LineEntry } from "#entries";

/**
 * Hands what help knows of a program's commands to what presents them otherwise.
 */
export interface HelpReader {
  /**
   * Whether `command` itself is plumbing, serving other programs.
   */
  isPlumbing(command: CommandDeclaration): boolean;
  /**
   * What help prints of `target` and the commands under it, then of those
   * unavailable and of what failed to load, each entry with its report kind.
   */
  describe(
    inspector: ProgramInspector,
    target: Pick<TakeOverRequest, "path" | "commands">,
  ): Promise<
    readonly {
      readonly entry: DataEntry | LineEntry;
      readonly kind: "log" | "info" | "warn";
    }[]
  >;
}
