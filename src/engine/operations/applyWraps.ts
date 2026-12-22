import { runEngine } from "#engine/operations/runEngine.ts";
import { isTriggered } from "#engine/utils/isTriggered.ts";
import type { ExtensionDeclaration, WrapRequest } from "#declarations";
import type { Verbosity } from "#reports";

/**
 * Lets each extension wrapping an ended run read it, in order: those an option
 * among `given` or the run's `verbosity` triggers. `describe` reads the run
 * once, only when one is.
 */
export async function applyWraps(
  extensions: readonly ExtensionDeclaration[],
  {
    given,
    verbosity,
  }: {
    readonly given: ReadonlySet<string>;
    readonly verbosity: Verbosity;
  },
  describe: () => WrapRequest,
): Promise<void> {
  const wraps = extensions.flatMap((extension) => {
    const { wrap } = extension;

    return wrap !== undefined &&
      (isTriggered(wrap, given) || wrap.verbosity === verbosity)
      ? { extension, engine: wrap.engine }
      : [];
  });

  if (wraps.length === 0) {
    return;
  }

  const request = describe();

  for (const { extension, engine } of wraps) {
    await runEngine(extension, engine, request);
  }
}
