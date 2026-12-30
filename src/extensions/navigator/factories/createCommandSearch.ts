import {
  every,
  filter,
  includes,
  join,
  partition,
} from "@auaust/toolkit/array";
import {
  split,
  toLowerCase,
  includes as toolkitIncludes,
} from "@auaust/toolkit/string";

import { listLevel } from "#extensions/navigator/operations/listLevel.ts";
import type { ProgramInspector } from "#declarations";
import type { CommandSearch } from "#extensions/navigator/apis";
import type { CommandRow } from "#extensions/navigator/types";

/**
 * Creates the search of the commands under `direct`, those a group holds.
 */
export function createCommandSearch(
  inspector: ProgramInspector,
  direct: readonly CommandRow[],
): CommandSearch {
  const found = [...direct];

  let state: "idle" | "running" | "over" = "idle";

  function isRunning() {
    return state === "running";
  }

  /** @effectful */
  async function openGroup(row: CommandRow): Promise<readonly CommandRow[]> {
    const [command, ...above] = row.commands.toReversed();

    if (!row.group || command === undefined || includes(above, command)) {
      return [];
    }

    try {
      const { commands } = await listLevel(inspector, row);

      return commands;
    } catch {
      return [];
    }
  }

  /** @effectful */
  async function openGroups(onFound: () => void) {
    let rows = direct;

    while (rows.length > 0) {
      const below: CommandRow[] = [];

      for (const row of rows) {
        const opened = isRunning() ? await openGroup(row) : [];

        below.push(...opened);
        found.push(...opened);

        if (opened.length > 0) {
          onFound();
        }
      }

      rows = below;
    }

    state = "over";

    onFound();
  }

  /** @pure */
  function match(typed: string): readonly CommandRow[] {
    const words = split(toLowerCase(typed), /\s+/u);

    function matches(text: string): boolean {
      return every(words, (word) => toolkitIncludes(toLowerCase(text), word));
    }

    function readNames({ path, commands }: CommandRow): string {
      return join([...path, ...(commands.at(-1)?.aliases ?? [])], " ");
    }

    const [named, others] = partition(found, (row) => matches(readNames(row)));

    const described = filter(others, (row) => {
      return matches(`${readNames(row)} ${row.description}`);
    });

    const [plumbing, ordinary] = partition([...named, ...described], (row) => {
      return row.plumbing;
    });

    return [...ordinary, ...plumbing];
  }

  return {
    match,
    isRunning,
    start(onFound) {
      if (state !== "idle") {
        return;
      }

      state = "running";

      void openGroups(onFound);
    },
    stop() {
      state = "over";
    },
  };
}
