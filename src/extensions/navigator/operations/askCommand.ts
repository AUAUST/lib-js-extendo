import { every, filter, join, last, map } from "@auaust/toolkit/array";
import { floor, max, min } from "@auaust/toolkit/math";
import { trim } from "@auaust/toolkit/string";

import { describeFailures } from "#engine";
import { createCommandSearch } from "#extensions/navigator/factories/createCommandSearch.ts";
import { listLevel } from "#extensions/navigator/operations/listLevel.ts";
import { labelRow } from "#extensions/navigator/utils/labelRow.ts";
import { leavePlace } from "#extensions/navigator/utils/leavePlace.ts";
import { namePlace } from "#extensions/navigator/utils/namePlace.ts";
import type {
  CommandRow,
  Level,
  Navigation,
  Place,
  PromptRow,
} from "#extensions/navigator/types";

/**
 * What a row of a group's list leads to.
 */
type LevelRow =
  | CommandRow
  | { readonly kind: "self" | "plumbing" | "up" | "unavailable" };

/**
 * A group's commands, or its plumbing ones alone.
 */
interface View {
  readonly place: Place;
  readonly plumbing: boolean;
}

const nameLimit = 28;

/**
 * The view `view` was reached from, `undefined` at the program's root.
 *
 * @pure
 */
function leaveView({ place, plumbing }: View): View | undefined {
  const above = plumbing ? place : leavePlace(place);

  return above && { place: above, plumbing: false };
}

/**
 * The rows of `level` before anything is typed, plumbing commands behind one of
 * their own unless the group holds no others or was asked for them.
 *
 * @pure
 */
function listRows(
  level: Level,
  view: View,
  columns: number,
): PromptRow<LevelRow>[] {
  const ordinary = filter(level.commands, ({ plumbing }) => !plumbing);
  const plumbing = filter(level.commands, (row) => row.plumbing);
  const apart = !view.plumbing && ordinary.length > 0 && plumbing.length > 0;
  const shown = view.plumbing || ordinary.length === 0 ? plumbing : ordinary;
  const above = leaveView(view);

  const names = map(shown, nameRow);

  const width = min(
    max(0, ...map(names, ({ length }) => length)),
    nameLimit,
    floor(columns / 2),
  );

  const rows: PromptRow<LevelRow>[] = shown.map((row) => {
    return {
      value: row,
      label: labelRow(nameRow(row), row.description, { columns, width }),
    };
  });

  if (view.place.commands.at(-1)?.action !== undefined && !view.plumbing) {
    rows.unshift({
      value: { kind: "self" },
      label: labelRow(`${namePlace(view.place)} itself`, "", { columns }),
    });
  }

  if (apart) {
    rows.push({
      value: { kind: "plumbing" },
      label: labelRow(
        `plumbing commands (${plumbing.length}) ›`,
        "those serving other programs",
        { columns },
      ),
    });
  }

  if (above !== undefined) {
    rows.push({
      value: { kind: "up" },
      label: labelRow(`‹ back to ${namePlace(above.place)}`, "", { columns }),
    });
  }

  rows.push(
    ...map(level.unavailable, ({ name, reason }) => {
      return {
        value: { kind: "unavailable" } as const,
        label: labelRow(name, `unavailable: ${reason}`, { columns, width }),
        disabled: true,
      };
    }),
  );

  return rows;
}

function nameRow({ path, group }: CommandRow): string {
  return `${last(path) ?? ""}${group ? " ›" : ""}`;
}

/**
 * Asks for a row of the group `view` shows, or, once something is typed, for a
 * command at any depth below it.
 */
async function askRow(
  view: View,
  { inspector, line, prompts }: Navigation,
): Promise<LevelRow | undefined> {
  const { place } = view;
  const name = namePlace(place);

  const level = await prompts.wait(
    `Loading the commands of ${name}`,
    listLevel(inspector, place),
  );

  for (const description of describeFailures(level.failures)) {
    prompts.warn(description);
  }

  const search = createCommandSearch(inspector, level.commands);
  const rows = listRows(level, view, prompts.measureRow());
  const onlyPlumbing = every(level.commands, ({ plumbing }) => plumbing);
  const leaving = leaveView(view) === undefined ? "leaves" : "goes back";

  function labelFound(row: CommandRow): PromptRow<LevelRow> {
    const path = [...row.path.slice(place.path.length, -1), nameRow(row)];
    const marked = row.plumbing && !onlyPlumbing;

    return {
      value: row,
      label: labelRow(
        `${join(path, " ")}${marked ? " (plumbing)" : ""}`,
        row.description,
        { columns: prompts.measureRow() },
      ),
    };
  }

  function findPath(row: LevelRow | undefined): Place["path"] {
    if (row?.kind === "command") {
      return row.path;
    }

    return (row?.kind === "up" ? leaveView(view)?.place : place)?.path ?? [];
  }

  try {
    return await prompts.search<LevelRow>({
      readMessage() {
        const loading = search.isRunning() ? " Still searching…" : "";

        return `${name}: choose a ${view.plumbing ? "plumbing command" : "command"}. Esc ${leaving}.${loading}`;
      },
      readLine(row) {
        return line.compare(place.path, findPath(row));
      },
      list(typed, redraw) {
        if (trim(typed) === "") {
          return rows;
        }

        search.start(redraw);

        return map(search.match(trim(typed)), labelFound);
      },
      async refuse({ kind }) {
        return kind === "unavailable"
          ? "This command is unavailable"
          : undefined;
      },
    });
  } finally {
    search.stop();
  }
}

/**
 * Asks for a command to run, from the group at `start` down into others and up
 * to the program's root, `undefined` once the person leaves from there.
 */
export async function askCommand(
  start: Place,
  navigation: Navigation,
): Promise<Place | undefined> {
  let view: View | undefined = { place: start, plumbing: false };

  while (view !== undefined) {
    const row: LevelRow | undefined = await askRow(view, navigation);

    if (row?.kind === "self") {
      return view.place;
    }

    if (row?.kind === "command") {
      if (!row.group) {
        return row;
      }

      view = { place: row, plumbing: false };
    } else {
      view = row?.kind === "plumbing"
        ? { ...view, plumbing: true }
        : leaveView(view);
    }
  }
}
