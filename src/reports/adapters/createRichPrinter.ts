import type { styleText } from "node:util";

import { isString } from "@auaust/toolkit";
import { includes, join, map, some } from "@auaust/toolkit/array";
import { getOwn } from "@auaust/toolkit/object";
import { split } from "@auaust/toolkit/string";

import {
  listSpans,
  type ProgressEntry,
  type ReportEntry,
  type ReportSpan,
  type ReportText,
  type SpanStyle,
  type TreeNode,
} from "#entries";
import { formatReportTime } from "#reports/utils/formatReportTime.ts";
import { layoutNodeBody } from "#reports/utils/layoutNodeBody.ts";
import { measureColumns } from "#reports/utils/measureColumns.ts";
import { readReportText } from "#reports/utils/readReportText.ts";
import { renderEntry } from "#reports/utils/renderEntry.ts";
import { selectStream } from "#reports/utils/selectStream.ts";
import type { StatusLine } from "#reports/apis";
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
    some(text, (span) => {
      return !isString(span) && span.style === "failure";
    })
  );
}

function isUpdatable(stream: NodeJS.WriteStream): boolean {
  return stream.isTTY && process.env["TERM"] !== "dumb";
}

function createPainter(
  stream: NodeJS.WriteStream,
  dimmed: boolean,
): EntryPainter {
  const now = Date.now();

  const columns = stream.isTTY && stream.columns > 0
    ? stream.columns - margin.length
    : undefined;

  const utility = process.getBuiltinModule("node:util");

  function style(format: TextFormat | undefined, text: string): string {
    return format === undefined || text === ""
      ? text
      : utility.styleText(format, text, { stream });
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
      return style("dim", join(map(spans, show), ""));
    }

    return join(
      map(spans, (span) => {
        return isString(span)
          ? span
          : style(getOwn(spanFormats, span.style), show(span));
      }),
      "",
    );
  }

  function measure(reported: ReportText): number {
    return measureColumns(join(map(listSpans(reported), show), ""));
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

  function body(node: TreeNode, indent: number): string[] {
    return layoutNodeBody(
      node,
      columns === undefined ? undefined : columns - indent,
      {
        text,
        measure,
        mark,
      },
    );
  }

  return {
    text,
    measure,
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
  const utility = process.getBuiltinModule("node:util");

  const [first = "", ...rest] = lines;

  return [
    `${utility.styleText(lead.format, lead.glyph, { stream })} ${first}`,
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
 * Creates a printer for a person: results and completion lines to stdout, the
 * rest to stderr, where a terminal shows its status as one line.
 */
export function createRichPrinter(): Required<Printer> {
  let printed: "nothing" | "line" | "block" = "nothing";

  let last: NodeJS.WriteStream | undefined;

  let finished = false;

  let awaited: ProgressEntry | undefined;

  let line: StatusLine | undefined;

  let loading: Promise<void> | undefined;

  /** @effectful */
  async function loadLine() {
    const {
      createStatusLine,
    } = await import("#reports/factories/createStatusLine.ts");

    line = createStatusLine(process.stderr);

    if (awaited !== undefined) {
      line.show(awaited);
    }
  }

  /** @effectful */
  function status(progress: ProgressEntry | null) {
    if (finished || !isUpdatable(process.stderr)) {
      return;
    }

    awaited = progress ?? undefined;

    if (progress === null) {
      line?.clear();
    } else if (line === undefined) {
      loading ??= loadLine();
    } else {
      line.show(progress);
    }
  }

  /** @observing */
  function print(entry: ReportEntry, kind: ReportKind) {
    const stream = process[selectStream(kind)];

    const painter = createPainter(stream, kind === "debug");

    const lines = decorate(entry, kind, renderEntry(entry, painter), stream);

    if (lines.length === 0) {
      return;
    }

    awaited = undefined;

    line?.hide();

    const block = !includes(["line", "progress", "stack"], entry.kind);

    const spaced = printed !== "line" || block;

    const inset = map(split(join(lines, "\n"), "\n"), (line) => {
      return line === "" ? line : `${margin}${line}`;
    });

    stream.write(`${spaced ? "\n" : ""}${join(inset, "\n")}\n`);

    printed = block ? "block" : "line";

    last = stream;
  }

  /** @observing */
  function finish() {
    finished = true;

    awaited = undefined;

    line?.clear();

    last?.write("\n");

    printed = "nothing";

    last = undefined;
  }

  return {
    print,
    status,
    finish,
  };
}
