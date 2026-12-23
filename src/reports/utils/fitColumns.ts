import getTruncatedWidth from "fast-string-truncated-width";

const ellipsis = "…";

const graphemes = new Intl.Segmenter();

function measure(text: string): number {
  return getTruncatedWidth(text).width;
}

/**
 * `text` cut to `columns` terminal columns, an ellipsis ending what it cuts,
 * with the columns it takes.
 *
 * @pure
 */
export function fitColumns(
  text: string,
  columns: number,
): { fitted: string; width: number } {
  const full = measure(text);

  if (full <= columns) {
    return { fitted: text, width: full };
  }

  if (columns < ellipsis.length) {
    return { fitted: "", width: 0 };
  }

  let kept = "";
  let width = ellipsis.length;

  for (const { segment } of graphemes.segment(text)) {
    const size = measure(segment);

    if (width + size > columns) {
      break;
    }

    kept += segment;
    width += size;
  }

  return { fitted: `${kept}${ellipsis}`, width };
}
