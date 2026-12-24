/**
 * The usage line of `program`'s help, with the legend of its notation.
 *
 * @pure
 */
export function describeHelpUsage(program: string): string {
  return `Usage: ${program} [run options] <command path> [arguments] [options]. <name> is required, [name] optional, name... repeatable; an option applies to the command it follows, a run option to the whole run, wherever it stands.`;
}
