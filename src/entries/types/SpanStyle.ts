/**
 * What a span of reported text means, each printer choosing how it looks; a
 * `time` span holds an ISO 8601 time.
 */
export type SpanStyle =
  | "success"
  | "failure"
  | "warning"
  | "path"
  | "identifier"
  | "command"
  | "emphasis"
  | "muted"
  | "time";
