import { CommandUsageError } from "#core/errors/CommandUsageError.ts";

/**
 * The usage error of the run option `flags` given `value` after `previous`
 * earlier in the run.
 *
 * @pure
 */
export function disagreeingRunOption(
  flags: string,
  value: unknown,
  previous: unknown,
): CommandUsageError {
  return new CommandUsageError(
    `option '${flags}' argument '${String(value)}' disagrees with '${String(previous)}' given earlier in the run`,
  );
}
