import { assemble, flatMap, join, map } from "@auaust/toolkit/array";
import { capitalize } from "@auaust/toolkit/string";

import {
  dataEntry,
  lineEntry,
  styled,
  tableEntry,
  titleEntry,
  type DataEntry,
  type ReportContent,
  type ReportSpan,
} from "#entries";
import { describeDeeperCommands } from "#extensions/help/utils/describeDeeperCommands.ts";
import { describeHelpPaths } from "#extensions/help/utils/describeHelpPaths.ts";
import { describeHelpUsage } from "#extensions/help/utils/describeHelpUsage.ts";
import { describeRunOptionNames } from "#extensions/help/utils/describeRunOptionNames.ts";
import { describeUnavailableCount } from "#extensions/help/utils/describeUnavailableCount.ts";
import { helpFactRows } from "#extensions/help/utils/helpFactRows.ts";
import { helpTree } from "#extensions/help/utils/helpTree.ts";
import { helpValueRow } from "#extensions/help/utils/helpValueRow.ts";
import { listHelpRemarks } from "#extensions/help/utils/listHelpRemarks.ts";
import { outlineHelp } from "#extensions/help/utils/outlineHelp.ts";
import type { HelpContract, HelpListing } from "#extensions/help/types";

const columns = [{ align: "start" }, { align: "start" }] as const;

function describeTitle(listing: HelpListing, program: string): ReportSpan[] {
  const { paths, usage, description } = listing;

  const named = map(paths, (path) => {
    return path.length === 0 ? [program] : path;
  });

  return assemble(
    [styled("command", describeHelpPaths(named))],
    usage !== "" && [` ${usage}`],
    description !== undefined && ["  ", styled("muted", description)],
    listHelpRemarks(listing).flatMap((remark) => {
      return ["  ", styled("muted", `(${remark})`)];
    }),
  );
}

function listingEntry(listing: HelpListing, program: string): ReportContent {
  const rows = [
    ...helpFactRows({ ...listing, aliases: [] }, 0),
    ...flatMap(listing.mounts, ({ paths, description = "", ...facts }) => {
      return [
        { cells: [`${describeHelpPaths(paths)}:`, description] },
        ...helpFactRows(facts, 1),
      ];
    }),
  ];

  const aliases = listing.aliases.length > 0
    ? [styled("muted", ` (aliases: ${join(listing.aliases, ", ")})`)]
    : [];

  const title = [...describeTitle(listing, program), ...aliases];

  return rows.length === 0
    ? titleEntry(title)
    : tableEntry({
        title,
        columns,
        rows,
      });
}

/**
 * The entry reporting a program's help: `contract` as data; for agents and
 * people, how many commands are unavailable, then the command named and its
 * direct subcommands in full, the deeper ones in overview. Agents get the run
 * options in full before the root's listings, by name after those of a path.
 *
 * @pure
 */
export function helpEntry(contract: HelpContract): DataEntry {
  const { program, listings } = contract;
  const { isRoot, runOptions, direct, deeper } = outlineHelp(contract);
  const count = describeUnavailableCount(contract);
  const counted = count === undefined ? [] : [lineEntry(count)];
  const overview = describeDeeperCommands(program);
  const named = describeRunOptionNames({ program, runOptions });

  return dataEntry(
    contract,
    assemble(
      isRoot && [lineEntry(describeHelpUsage(program))],
      counted,
      isRoot && [
        tableEntry({
          title: "Run options",
          columns,
          rows: runOptions.map((option) => {
            return helpValueRow(option.flags, option, 0);
          }),
        }),
      ],
      map(direct, (listing) => listingEntry(listing, program)),
      deeper.length > 0 && [
        titleEntry(`${capitalize(overview.label)} ${overview.note}`),
      ],
      map(deeper, (listing) => listingEntry(listing, program)),
      !isRoot &&
        listings[0]?.kind !== "forwarding" && [
          lineEntry(`Run options: ${named.names} (${named.note})`),
        ],
    ),
    { person: [...counted, helpTree(contract)] },
  );
}
