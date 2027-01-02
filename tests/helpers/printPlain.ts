import { stripVTControlCharacters } from "node:util";

import { printWith } from "#tests/helpers/printWith.ts";
import type { Printer, ReportEntry } from "#reports";

export function printPlain(printer: Printer, entry: ReportEntry): string {
  return stripVTControlCharacters(printWith(printer, entry));
}
