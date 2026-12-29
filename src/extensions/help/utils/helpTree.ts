import { assemble, join, map, some } from "@auaust/toolkit/array";

import {
  styled,
  treeEntry,
  type ReportSpan,
  type TreeEntry,
  type TreeNode,
} from "#entries";
import { describeDeeperCommands } from "#extensions/help/utils/describeDeeperCommands.ts";
import { describeHelpPaths } from "#extensions/help/utils/describeHelpPaths.ts";
import { describeHelpSections } from "#extensions/help/utils/describeHelpSections.ts";
import { helpRunOptionsNode } from "#extensions/help/utils/helpRunOptionsNode.ts";
import { joinSpanLines } from "#extensions/help/utils/joinSpanLines.ts";
import { listHelpRemarks } from "#extensions/help/utils/listHelpRemarks.ts";
import { outlineHelp } from "#extensions/help/utils/outlineHelp.ts";
import type {
  HelpContract,
  HelpListing,
  HelpMount,
} from "#extensions/help/types";

function describeConsider(consider: string | undefined): ReportSpan[][] {
  return consider === undefined ? [] : [[`consider: ${consider}`]];
}

function describeAliases(aliases: readonly string[]): ReportSpan[][] {
  return aliases.length === 0
    ? []
    : [[styled("muted", `aliases: ${join(aliases, ", ")}`)]];
}

function mountNode({ paths, description = "", ...facts }: HelpMount): TreeNode {
  const { sections, note } = describeHelpSections(facts);

  const lines = assemble(
    describeConsider(facts.consider),
    describeAliases(facts.aliases),
    note !== undefined && [[note]],
  );

  return {
    tag: describeHelpPaths(paths),
    label: description,
    heading: true,
    ...(lines.length > 0 && { text: joinSpanLines(lines) }),
    children: sections,
  };
}

function listingNode(
  listing: HelpListing,
  program: string,
  runOptions?: TreeNode,
): TreeNode {
  const isRoot = some(listing.paths, (path) => {
    return path.length === 0;
  });

  const named = map(listing.paths, (path) => {
    return path.length === 0 ? [program] : [program, ...path];
  });

  const { sections, note } = describeHelpSections(listing);

  const usage = assemble(
    [styled("command", describeHelpPaths(named))],
    listing.usage !== "" && [" ", styled("muted", listing.usage)],
  );

  return {
    tag: isRoot ? program : describeHelpPaths(listing.paths),
    label: listing.description ?? "",
    heading: true,
    text: joinSpanLines(
      assemble(
        [usage],
        describeConsider(listing.consider),
        describeAliases(listing.aliases),
        listHelpRemarks(listing).map((remark) => {
          return [styled("muted", remark)];
        }),
        note !== undefined && [[note]],
      ),
    ),
    children: assemble(
      sections,
      map(listing.mounts, mountNode),
      runOptions !== undefined && listing.kind !== "forwarding" && [runOptions],
    ),
  };
}

/** @pure */
function deeperNodes(
  program: string,
  deeper: readonly HelpListing[],
): TreeNode[] {
  if (deeper.length === 0) {
    return [];
  }

  const { label, note } = describeDeeperCommands(program);

  return [
    {
      label,
      heading: true,
      text: [styled("muted", note)],
      children: map(deeper, (listing) => listingNode(listing, program)),
    },
  ];
}

/**
 * The tree a person reads `contract` through: per listing its usage and sections,
 * the first closing with the run options, listed in full only at the program's
 * root, then the deeper commands in overview.
 *
 * @pure
 */
export function helpTree(contract: HelpContract): TreeEntry {
  const { program } = contract;
  const outline = outlineHelp(contract);

  return treeEntry([
    ...map(outline.direct, (listing, index) => {
      return listingNode(
        listing,
        program,
        index === 0 ? helpRunOptionsNode(program, outline) : undefined,
      );
    }),
    ...deeperNodes(program, outline.deeper),
  ]);
}
