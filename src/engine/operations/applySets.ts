import { runEngine } from "#engine/operations/runEngine.ts";
import { isTriggered } from "#engine/utils/isTriggered.ts";
import type { ExtensionDeclaration, SetRequest } from "#declarations";

/**
 * Lets each extension an option among `given` triggers set the run's state, in
 * order, and returns the scenario the last one setting it chose, else `scenario`,
 * with what those failing threw, none keeping the others from setting theirs.
 */
export async function applySets(
  extensions: readonly ExtensionDeclaration[],
  given: ReadonlySet<string>,
  {
    scenario: declared,
    ...request
  }: Pick<SetRequest, "values" | "setVerbosity"> & {
    readonly scenario: string | undefined;
  },
): Promise<{
  readonly scenario: string | undefined;
  readonly failures: readonly unknown[];
}> {
  const failures: unknown[] = [];

  let scenario = declared;

  for (const extension of extensions) {
    const { set } = extension;

    if (set !== undefined && isTriggered(set, given)) {
      try {
        await runEngine(extension, set.engine, {
          ...request,
          setScenario(name) {
            scenario = name;
          },
        });
      } catch (error) {
        failures.push(error);
      }
    }
  }

  return { scenario, failures };
}
