import {
  filter,
  flatMap,
  includes,
  map,
  partition,
  some,
} from "@auaust/toolkit/array";
import { defined } from "@auaust/toolkit/object";
import { split } from "@auaust/toolkit/string";

import type {
  HelpContract,
  HelpFacts,
  HelpListing,
  HelpOption,
  HelpOutline,
} from "#extensions/help/types";

/**
 * What choosing a command takes of `facts`, its aliases, options, subcommands
 * and closing text dropped.
 *
 * @pure
 */
function outlineFacts({
  description,
  consider,
  arguments: declared,
}: HelpFacts): HelpFacts {
  return defined({
    description,
    consider,
    aliases: [],
    arguments: declared,
    options: [],
    subcommands: [],
  });
}

/**
 * Outlines `listing`, its usage alone stating the arguments its paths share.
 *
 * @pure
 */
function outlineListing(listing: HelpListing): HelpListing {
  const { paths, kind, usage, plumbing, mounts } = listing;

  return {
    ...outlineFacts(listing),
    arguments: [],
    paths,
    kind,
    usage,
    remarks: [],
    plumbing,
    mounts: flatMap(mounts, (mount) => {
      const facts = outlineFacts(mount);

      return facts.description === undefined &&
        facts.consider === undefined &&
        facts.arguments.length === 0
        ? []
        : [{ ...facts, paths: mount.paths }];
    }),
  };
}

/**
 * Drops the conflicts of `option` naming no option among `printed`.
 *
 * @pure
 */
function keepPrintedConflicts(
  option: HelpOption,
  printed: readonly HelpOption[],
): HelpOption {
  return {
    ...option,
    conflicts: filter(option.conflicts, (conflict) => {
      return some(printed, ({ flags }) => {
        return includes(split(flags, " "), conflict);
      });
    }),
  };
}

/**
 * Splits the listings of `contract` into those a reader gets in full, the command
 * named and its direct subcommands, and an overview of the others.
 *
 * @pure
 */
export function outlineHelp({
  runOptions,
  listings,
}: HelpContract): HelpOutline {
  const depth = listings[0]?.paths[0]?.length ?? 0;

  const [direct, deeper] = partition(listings, ({ paths }) => {
    return some(paths, (path) => path.length <= depth + 1);
  });

  const printed = [
    ...runOptions,
    ...flatMap(direct, ({ options, mounts }) => {
      return [...options, ...flatMap(mounts, (mount) => mount.options)];
    }),
  ];

  return {
    isRoot: depth === 0,
    runOptions: map(runOptions, (option) => {
      return keepPrintedConflicts(option, printed);
    }),
    direct,
    deeper: map(deeper, outlineListing),
  };
}
