import { some } from "@auaust/toolkit/array";

/**
 * Whether one of `options`, those triggering an extension, is among the
 * names `given`.
 *
 * @pure
 */
export function isTriggered(
  { options }: { readonly options: readonly string[] },
  given: ReadonlySet<string>,
): boolean {
  return some(options, (name) => given.has(name));
}
