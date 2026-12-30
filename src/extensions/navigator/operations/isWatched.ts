import type { RedirectRequest } from "#declarations";

const watched = "human";

/**
 * Whether a person watches the run: its input and error output are terminals, and
 * it prints for people, by its environment as by the scenario it names, if any.
 */
export async function isWatched({
  scenario = watched,
  detectScenario,
}: Pick<RedirectRequest, "scenario" | "detectScenario">): Promise<boolean> {
  return (
    process.stdin.isTTY &&
    process.stderr.isTTY &&
    process.env["TERM"] !== "dumb" &&
    scenario === watched &&
    (await detectScenario()) === watched
  );
}
