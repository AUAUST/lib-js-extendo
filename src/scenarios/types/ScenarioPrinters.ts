import type { PrinterLoader } from "#scenarios/types/PrinterLoader.ts";

/**
 * The printer loader of each scenario, by scenario name.
 */
export type ScenarioPrinters = Readonly<Record<string, PrinterLoader>>;
