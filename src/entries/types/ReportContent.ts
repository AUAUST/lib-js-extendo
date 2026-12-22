import type { DataEntry } from "#entries/types/DataEntry.ts";
import type { LineEntry } from "#entries/types/LineEntry.ts";
import type { ListEntry } from "#entries/types/ListEntry.ts";
import type { StackEntry } from "#entries/types/StackEntry.ts";
import type { TableEntry } from "#entries/types/TableEntry.ts";
import type { TitleEntry } from "#entries/types/TitleEntry.ts";
import type { TreeEntry } from "#entries/types/TreeEntry.ts";

/**
 * An entry a command reports at any level.
 */
export type ReportContent =
  | LineEntry
  | TitleEntry
  | ListEntry
  | TableEntry
  | TreeEntry
  | StackEntry
  | DataEntry;
