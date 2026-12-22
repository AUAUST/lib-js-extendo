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
  return options.some((name) => given.has(name));
}
