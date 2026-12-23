import { getReporter } from "#declarations";

/**
 * The engine printing `value`, a program's version, through its run's reporter.
 *
 * @pure
 */
export function versionPrinter(value: string): () => void {
  /** @effectful */
  function print() {
    getReporter().log(value);
  }

  return print;
}
