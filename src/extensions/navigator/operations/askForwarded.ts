import { namePlace } from "#extensions/navigator/utils/namePlace.ts";
import { splitWords } from "#extensions/navigator/utils/splitWords.ts";
import type { Navigation, Place } from "#extensions/navigator/types";

/**
 * Asks for the raw arguments of the forwarding command at `place`, `confirm`
 * settling them as it does those of any other command.
 */
export async function askForwarded<Settled>(
  place: Place,
  { prompts }: Navigation,
  confirm: (args: readonly string[]) => Promise<Settled | undefined>,
): Promise<Settled | undefined> {
  let given = "";

  for (;;) {
    const written = await prompts.write(
      `Arguments of ${namePlace(place)}, passed on as they are; quote those holding spaces`,
      {
        given,
        async refuse(text) {
          return splitWords(text) === undefined
            ? "A quote or a backslash is left open"
            : undefined;
        },
      },
    );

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
