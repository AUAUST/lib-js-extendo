import type { CommandUsageError } from "#core/errors/CommandUsageError.ts";

/**
 * The usage errors of unknown names, each with the names its suggestion chooses
 * from once the error is reported.
 */
export type Misspellings = Map<
  CommandUsageError,
  { readonly name: string; readonly candidates: readonly string[] }
>;
