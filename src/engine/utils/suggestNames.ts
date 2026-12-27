import { awaitAll } from "@auaust/toolkit/async";

import { CommandUsageError } from "#declarations";
import { suggestName } from "#engine/utils/suggestName.ts";
import type { Misspellings } from "#engine/types";

/**
 * `errors`, those `misspelled` holds completed by a suggestion.
 *
 * @confined
 */
export function suggestNames(
  errors: readonly CommandUsageError[],
  misspelled: Misspellings,
): Promise<CommandUsageError[]> {
  return awaitAll(
    errors.map(async (error) => {
      const misspelling = misspelled.get(error);

      if (misspelling === undefined) {
        return error;
      }

      const { name, candidates } = misspelling;

      return new CommandUsageError(
        `${error.message}${await suggestName(name, candidates)}`,
      );
    }),
  );
}
