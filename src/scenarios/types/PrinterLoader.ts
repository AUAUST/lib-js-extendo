import type { MaybePromise } from "@auaust/toolkit/types";

import type { Printer } from "#reports";

/**
 * Loads a scenario's printer, importing it only once its scenario resolves.
 */
export type PrinterLoader = () => MaybePromise<Printer>;
