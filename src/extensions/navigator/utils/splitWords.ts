const part = /(?<space>\s+)|'(?<single>[^']*)'|"(?<double>(?:[^"\\]|\\[\s\S])*)"|\\(?<escaped>[\s\S])|(?<bare>[^\s"'\\]+)/uy;

/**
 * The words a POSIX shell splits `text` into, expanding nothing, or `undefined`
 * when a quote or an escape is left open.
 *
 * @pure
 */
export function splitWords(text: string): readonly string[] | undefined {
  const words: string[] = [];

  let word: string | undefined;
  let end = 0;

  for (const match of text.matchAll(new RegExp(part, "guy"))) {
    const { space, single, double, escaped, bare } = match.groups ?? {};

    end = match.index + match[0].length;

    if (space === undefined) {
      word = `${word ?? ""}${single ?? double?.replaceAll(/\\(["$\\`])/gu, "$1") ?? escaped ?? bare ?? ""}`;
    } else if (word !== undefined) {
      words.push(word);
      word = undefined;
    }
  }

  if (end < text.length) {
    return;
  }

  return word === undefined ? words : [...words, word];
}
