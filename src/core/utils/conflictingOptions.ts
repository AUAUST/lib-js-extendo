import { CommandUsageError } from "#core/errors/CommandUsageError.ts";

/**
 * The usage error of the option `flags` given with the one `other` names,
 * which it conflicts with.
 *
 * @pure
 */
export function conflictingOptions(
  flags: string,
  other: string,
): CommandUsageError {
  return new CommandUsageError(
    `option '${flags}' cannot be used with option '${other}'`,
  );
}
