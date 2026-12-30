import { namePlace } from "#extensions/navigator/utils/namePlace.ts";
import { splitTyped } from "#extensions/navigator/utils/splitTyped.ts";
import { splitWords } from "#extensions/navigator/utils/splitWords.ts";
import type { Navigation, Place } from "#extensions/navigator/types";

/**
 * Asks for the raw arguments of the forwarding command at `place`, `confirm`
 * settling them as it does those of any other command.
 */
export async function askForwarded<Settled>(
  place: Place,
  { line, prompts }: Navigation,
  confirm: (args: readonly string[]) => Promise<Settled | undefined>,
): Promise<Settled | undefined> {
  let given = "";

  for (;;) {
    const written = await prompts.write({
      message: `Arguments of ${namePlace(place)}, passed on as they are; quote those holding spaces`,
      given,
      readLine(typed = "") {
        return line.compare(place.path, [...place.path, ...splitTyped(typed)]);
      },
      async refuse(text) {
        return splitWords(text) === undefined
          ? "A quote or a backslash is left open"
          : undefined;
      },
    });

    if (written === undefined) {
      return;
    }

    const settled = await confirm(splitWords(written) ?? []);

    if (settled !== undefined) {
      return settled;
    }

    given = written;
  }
}
