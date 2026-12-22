/**
 * Whether a process exiting with `code` fails.
 *
 * @pure
 */
export function isFailingExitCode(code: typeof process.exitCode): boolean {
  return code != null && Number(code) !== 0;
}
