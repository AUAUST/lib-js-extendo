import { styleText } from "node:util";

import { isString } from "@auaust/toolkit";
import { assemble } from "@auaust/toolkit/array";
import { max } from "@auaust/toolkit/math";

import {
  styled,
  type ReportEntry,
  type ReportField,
  type ReportSpan,
  type ReportText,
  type SpanStyle,
  type TreeNode,
} from "#entries";
import { formatReportTime } from "#reports/utils/formatReportTime.ts";
import { listSpans } from "#reports/utils/listSpans.ts";
import { readReportText } from "#reports/utils/readReportText.ts";
import { renderEntry } from "#reports/utils/renderEntry.ts";
import { selectStream } from "#reports/utils/selectStream.ts";
import { splitCodeSpans } from "#reports/utils/splitCodeSpans.ts";
import { wrapReportText } from "#reports/utils/wrapReportText.ts";
import type { Printer } from "#reports/ports";
import type { EntryPainter, ReportKind } from "#reports/types";

type TextFormat = Parameters<typeof styleText>[0];

const spanFormats = {
  success: "green",
  failure: "red",
  warning: "yellow",
  path: "cyan",
  identifier: "magenta",
  command: "cyan",
  emphasis: "bold",
  muted: "dim",
  time: "dim",
} as const satisfies Record<SpanStyle, TextFormat>;

const badgeFormat = [
  "bold",
  "bgBlue",
  "whiteBright",
] as const satisfies TextFormat;

const tagFormat = [
  "bold",
  "bgGray",
  "whiteBright",
] as const satisfies TextFormat;

const margin = " ";

const fieldGap = "  ";

interface PaintedLine {
  readonly painted: string;
  readonly width: number;
}

const leads = {
  error: { glyph: "✖", format: "red" },
  warn: { glyph: "⚠", format: "yellow" },
} as const satisfies Partial<
  Record<
    ReportKind,
    {
      glyph: string;
      format: TextFormat;
    }
  >
>;

function isFailure(text: ReportText): boolean {
  return (
    !isString(text) &&
    text.some((span) => {
      return !isString(span) && span.style === "failure";
    })
  );
}

function readItems({ value }: ReportField): readonly ReportText[] {
  return !isString(value) && "items" in value ? value.items : [value];
}

function createPainter(
  stream: NodeJS.WriteStream,
  dimmed: boolean,
): EntryPainter {
  const now = Date.now();

  const columns = stream.isTTY ? stream.columns - margin.length : undefined;

  function style(format: TextFormat, text: string): string {
    return text === "" ? text : styleText(format, text, { stream });
  }

  function show(span: ReportSpan): string {
    if (isString(span)) {
      return span;
    }

    return span.style === "time" ? formatReportTime(span.text, now) : span.text;
  }

  function text(reported: ReportText): string {
    const spans = listSpans(reported);

    if (dimmed) {
      return style("dim", spans.map(show).join(""));
    }

    return spans
      .map((span) => {
        return isString(span)
          ? span
          : style(spanFormats[span.style], show(span));
      })
      .join("");
  }

  function measure(reported: ReportText): number {
    return listSpans(reported).map(show).join("").length;
  }

  function badge(format: TextFormat, plain: string): string {
    return dimmed ? style("dim", plain) : style(format, ` ${plain} `);
  }

  function heading(reported: ReportText): string {
    return badge(badgeFormat, readReportText(reported));
  }

  function item(reported: ReportText): string {
    return dimmed ? text(reported) : style("bold", text(reported));
  }

  function tag(id: string): string {
    return badge(tagFormat, id);
  }

  function mark(line: string): string {
    return style("dim", line);
  }

  function mute(reported: ReportText): ReportSpan[] {
    return listSpans(reported).map((span) => {
      return isString(span) ? styled("muted", span) : span;
    });
  }

  function paintLines(
    spans: readonly ReportSpan[],
    width: number | undefined,
    lead: string,
  ): PaintedLine[] {
    return wrapReportText(spans, width).map((line, index) => {
      return {
        painted: `${index === 0 ? mark(lead) : " ".repeat(lead.length)}${text(line)}`,
        width: lead.length + measure(line),
      };
    });
  }

  function valueLines(
    field: ReportField,
    width: number | undefined,
  ): PaintedLine[] {
    const items = readItems(field);

    if (field.role === "reference") {
      return items.map((value) => {
        const muted = mute(value);

        return { painted: text(muted), width: measure(muted) };
      });
    }

    const lead = items.length > 1 ? "- " : "";

    return items.flatMap((value) => {
      return paintLines(
        splitCodeSpans(value),
        width === undefined ? undefined : width - lead.length,
        lead,
      );
    });
  }

  function closeLines(
    lines: readonly PaintedLine[],
    trailer: ReportText | undefined,
    width: number | undefined,
  ): readonly PaintedLine[] {
    if (trailer === undefined) {
      return lines;
    }

    const muted = mute(trailer);

    const closing = { painted: text(muted), width: measure(muted) };

    const last = lines.at(-1);

    if (
      last === undefined ||
      (width !== undefined &&
        last.width + fieldGap.length + closing.width > width)
    ) {
      return [...lines, closing];
    }

    return [
      ...lines.slice(0, -1),
      last.width === 0
        ? closing
        : {
            painted: `${last.painted}${fieldGap}${closing.painted}`,
            width: last.width + fieldGap.length + closing.width,
          },
    ];
  }

  function paragraph(reported: ReportText, indent: number): string[] {
    return paintLines(
      splitCodeSpans(reported),
      columns === undefined ? undefined : columns - indent,
      "",
    ).map(({ painted }) => {
      return painted;
    });
  }

  function fieldLines(
    fields: readonly ReportField[],
    indent: number,
  ): string[] {
    const shown = fields.filter(({ audience }) => audience !== "machine");

    const ordered = [
      ...shown.filter(({ role }) => role === "content"),
      ...shown.filter(({ role }) => role === "reference"),
    ];

    const nameWidth = max(
      0,
      ...ordered.map(({ name }) => {
        return measure(name);
      }),
    );

    const valueColumn = nameWidth + fieldGap.length;

    const width = columns === undefined
      ? undefined
      : columns - indent - valueColumn;

    return ordered.flatMap((field) => {
      const lines = closeLines(valueLines(field, width), field.trailer, width);

      const name = text(mute(field.name));

      const padding = " ".repeat(valueColumn - measure(field.name));

      return lines.map(({ painted, width: used }, index) => {
        if (used === 0) {
          return index === 0 ? name : "";
        }

        return index === 0
          ? `${name}${padding}${painted}`
          : `${" ".repeat(valueColumn)}${painted}`;
      });
    });
  }

  function body(
    { fields = [], text: closing }: TreeNode,
    indent: number,
  ): string[] {
    return assemble(
      fieldLines(fields, indent),
      closing !== undefined && paragraph(closing, indent),
    );
  }

  return {
    text,
    heading,
    group: heading,
    item,
    tag,
    body,
    mark,
    spaced: true,
    audience: "person",
  };
}

function leadLines(
  lines: readonly string[],
  lead: { glyph: string; format: TextFormat },
  stream: NodeJS.WriteStream,
): string[] {
  const [first = "", ...rest] = lines;

  return [
    `${styleText(lead.format, lead.glyph, { stream })} ${first}`,
    ...rest,
  ];
}

function decorate(
  entry: ReportEntry,
  kind: ReportKind,
  lines: readonly string[],
  stream: NodeJS.WriteStream,
): readonly string[] {
  if (entry.kind === "completion") {
    return leadLines(
      lines,
      isFailure(entry.text) ? leads.error : { glyph: "✔", format: "green" },
      stream,
    );
  }

  if (entry.kind === "line" && (kind === "error" || kind === "warn")) {
    return leadLines(lines, leads[kind], stream);
  }

  return lines;
}

/**
 * Creates a printer for a person: colored text inset and framed by blank lines,
 * titles as badges, debug dimmed; results and completion lines to stdout,
 * the rest to stderr.
 */
export function createRichPrinter(): Required<Printer> {
  let printed: "nothing" | "line" | "block" = "nothing";

  let last: NodeJS.WriteStream | undefined;

  /** @observing */
  function print(entry: ReportEntry, kind: ReportKind) {
    const stream = process[selectStream(kind)];

    const painter = createPainter(stream, kind === "debug");

    const lines = decorate(entry, kind, renderEntry(entry, painter), stream);

    if (lines.length === 0) {
      return;
    }

    const block = entry.kind !== "line" && entry.kind !== "stack";

    const spaced = printed !== "line" || block;

    const inset = lines
      .join("\n")
      .split("\n")
      .map((line) => {
        return line === "" ? line : `${margin}${line}`;
      });

    stream.write(`${spaced ? "\n" : ""}${inset.join("\n")}\n`);

    printed = block ? "block" : "line";

    last = stream;
  }

  /** @observing */
  function finish() {
    last?.write("\n");

    printed = "nothing";

    last = undefined;
  }

  return {
    print,
    finish,
  };
}
