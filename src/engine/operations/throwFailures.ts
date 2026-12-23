import { join } from "@auaust/toolkit/array";

import { describeFailures } from "#engine/operations/describeFailures.ts";

/**
 * Throws what `failures` holds, nothing when it is empty.
 *
 * @throws {unknown} Its only failure, or an error joining several.
 */
export function throwFailures(failures: readonly unknown[]): void {
  if (failures.length === 1) {
    throw failures[0];
  }

  if (failures.length > 1) {
    throw new AggregateError(failures, join(describeFailures(failures), "\n"));
  }
}
