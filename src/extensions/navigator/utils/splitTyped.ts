import { splitWords } from "#extensions/navigator/utils/splitWords.ts";

const endings = ["", "\\", "'", '"', '\\"'];

/**
 * The words of a `text` still being typed, a quote or an escape left open read
 * as if closed at its end.
 *
 * @pure
 */
export function splitTyped(text: string): readonly string[] {
  for (const ending of endings) {
    const words = splitWords(`${text}${ending}`);

    if (words !== undefined) {
      return words;
    }
  }

  return [];
}
