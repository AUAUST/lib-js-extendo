import { flatMap } from "@auaust/toolkit/array";

import { runEngine } from "#engine/operations/runEngine.ts";
import { throwFailures } from "#engine/operations/throwFailures.ts";
import { isTriggered } from "#engine/utils/isTriggered.ts";
import type { ExtensionDeclaration, WrapRequest } from "#declarations";
import type { Verbosity } from "#reports";

/**
 * Lets each extension wrapping an ended run read it, in order: those an option
 * among `given` or the run's `verbosity` triggers. `describe` reads the run
 * once, only when one is.
 *
 * @throws {unknown} What those failing throw, once each has read the run.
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
  const wraps = flatMap(extensions, (extension) => {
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

  const failures: unknown[] = [];

  for (const { extension, engine } of wraps) {
    try {
      await runEngine(extension, engine, request);
    } catch (error) {
      failures.push(error);
    }
  }

  throwFailures(failures);
}
