import type { CommandEntry } from "#core/types/CommandEntry.ts";

/**
 * A subcommand a source of a group provides, `label` naming the source in
 * configuration errors.
 */
export interface ProvidedEntry {
  readonly entry: CommandEntry;
  readonly label: string;
}
