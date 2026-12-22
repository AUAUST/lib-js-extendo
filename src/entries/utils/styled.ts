import type { SpanStyle, StyledSpan } from "#entries/types";

/**
 * A span of `text` marked with the meaning `style` names.
 *
 * @pure
 */
export function styled(style: SpanStyle, text: string): StyledSpan {
  return { text, style };
}
