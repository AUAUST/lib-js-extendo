import { runEngine } from "#engine/operations/runEngine.ts";
import { isTriggered } from "#engine/utils/isTriggered.ts";
import type { ExtensionDeclaration, SetRequest } from "#declarations";

/**
 * Lets each extension an option among `given` triggers set the run's state, in
 * order, and returns the scenario the last one setting it chose.
 */
export async function applySets(
  extensions: readonly ExtensionDeclaration[],
  given: ReadonlySet<string>,
  request: Pick<SetRequest, "values" | "setVerbosity">,
): Promise<string | undefined> {
  let scenario: string | undefined;

  for (const extension of extensions) {
    const { set } = extension;

    if (set !== undefined && isTriggered(set, given)) {
      await runEngine(extension, set.engine, {
        ...request,
        setScenario(name) {
          scenario = name;
        },
      });
    }
  }

  return scenario;
}
