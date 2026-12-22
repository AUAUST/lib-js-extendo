import type { CommandEntry } from "#core/types/CommandEntry.ts";

/**
 * A subcommand a source of a group provides, under its name and aliases, `label`
 * naming the source in configuration errors.
 */
export interface ProvidedEntry {
  readonly entry: CommandEntry;
  readonly name: string;
  readonly names: readonly string[];
  readonly label: string;
}
