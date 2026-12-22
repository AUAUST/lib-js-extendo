import { join } from "@auaust/toolkit/array";

import type { HelpReading } from "#extensions/help/types";

/**
 * Records `error`, keeping the `kind` of a command out of its help.
 *
 * @confined
 */
export function recordHelpFailure(
  { inspector, path, failures }: HelpReading,
  kind: string,
  error: unknown,
): void {
  failures.push(
    new Error(
      `The ${kind} of '${join([inspector.root.name, ...path], " ")}' failed to load`,
      { cause: error },
    ),
  );
}
