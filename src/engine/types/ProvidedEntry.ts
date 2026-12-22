import type { CommandEntry } from "#declarations";

/**
 * A subcommand a source of a group provides, `label` naming the source in
 * configuration errors and `reserved` telling whether an extension provides it.
 */
export interface ProvidedEntry {
  readonly entry: CommandEntry;
  readonly label: string;
  readonly reserved: boolean;
}
