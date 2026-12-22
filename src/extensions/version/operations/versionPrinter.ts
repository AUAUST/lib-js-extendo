import { getRunContext } from "#declarations";

/**
 * The engine printing `value`, a program's version, through its run's reporter.
 *
 * @pure
 */
export function versionPrinter(value: string): () => void {
  /** @effectful */
  function print() {
    getRunContext().reporter.log(value);
  }

  return print;
}
