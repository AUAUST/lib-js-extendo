import { raw } from "@auaust/toolkit/string";

const printableAscii = /^[ -~]*$/u;

const escapeSequence = raw`\u001B\][^\u0007\u001B]*(?:\u0007|\u001B\\)|(?:\u001B\[|\u009B)[0-?]*[ -\/]*[@-~]`;

const pictograph = raw`(?:\p{Emoji}\uFE0F\u20E3?|\p{Emoji_Modifier_Base}\p{Emoji_Modifier}|\p{Emoji_Presentation}[\u{E0020}-\u{E007F}]*)`;

const emoji = raw`\p{Regional_Indicator}{2}|${pictograph}(?:\u200D${pictograph})*`;

const zeroWidth = raw`[[\p{M}\p{Cc}\p{Cf}]--\u00AD]`;

const wideCharacter = raw`[[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Tangut}\u2329\u232A\u2FF0-\u303E\u3041-\u3247\u3250-\u4DBF\uFE10-\uFE19\uFE30-\uFE6B\uFF01-\uFF60\uFFE0-\uFFE6\u{1F200}-\u{1F265}\u{20000}-\u{3FFFD}]--[\uFF61-\uFFDC]]`;

/**
 * The terminal columns `text`, one line, takes: none for a control character or
 * an escape sequence, two for a wide character or an emoji.
 *
 * @pure
 */
export function measureColumns(text: string): number {
  if (printableAscii.test(text)) {
    return text.length;
  }

  const spaced = text
    .normalize("NFC")
    .replaceAll(new RegExp(escapeSequence, "gv"), "")
    .replaceAll("\t", "        ")
    .replaceAll(new RegExp(emoji, "gv"), "  ")
    .replaceAll(new RegExp(zeroWidth, "gv"), "")
    .replaceAll(new RegExp(wideCharacter, "gv"), "  ");

  return [...spaced].length;
}
