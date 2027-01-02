import { captureStreams } from "#tests/helpers/captureStreams.ts";
import type { Printer, ReportEntry } from "#reports";

export function printWith(printer: Printer, entry: ReportEntry): string {
  const { stdout } = captureStreams();

  printer.print(entry, "log");

  return stdout();
}
