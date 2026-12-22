import { abs, trunc } from "@auaust/toolkit/math";

const second = 1000;
const minute = 60 * second;
const hour = 60 * minute;
const day = 24 * hour;

const units = [
  ["year", 365 * day],
  ["month", 30 * day],
  ["day", day],
  ["hour", hour],
  ["minute", minute],
  ["second", second],
] as const satisfies readonly (readonly [Intl.RelativeTimeFormatUnit, number])[];

function formatRelative(elapsed: number): string {
  const [unit, length] = (
    units.find(([, size]) => {
      return abs(elapsed) >= size;
    }) ?? ["second", second]
  );

  return new Intl.RelativeTimeFormat("en", { numeric: "auto" }).format(
    -trunc(elapsed / length),
    unit,
  );
}

/**
 * ISO `time` as a person reads it at `now`: relative, then its local date, its
 * time of day only within a day; unparsable `time` unchanged.
 *
 * @pure
 */
export function formatReportTime(time: string, now: number): string {
  const at = Date.parse(time);

  if (Number.isNaN(at)) {
    return time;
  }

  const elapsed = now - at;

  const date = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(abs(elapsed) < day && {
      hour: "2-digit",
      minute: "2-digit",
    }),
  }).format(at);

  return `${formatRelative(elapsed)} · ${date}`;
}
