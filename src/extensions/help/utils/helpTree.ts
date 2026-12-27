import { isNotUndefined } from "@auaust/toolkit";
import {
  assemble,
  flatMap,
  join,
  last,
  map,
  some,
} from "@auaust/toolkit/array";
import { defined } from "@auaust/toolkit/object";
import { split } from "@auaust/toolkit/string";

import {
  styled,
  treeEntry,
  type ReportField,
  type ReportSpan,
  type TreeEntry,
  type TreeNode,
} from "#entries";
import { describeHelpPaths } from "#extensions/help/utils/describeHelpPaths.ts";
import { describeHelpUsage } from "#extensions/help/utils/describeHelpUsage.ts";
import { listHelpRemarks } from "#extensions/help/utils/listHelpRemarks.ts";
import { listHelpRules } from "#extensions/help/utils/listHelpRules.ts";
import type {
  HelpArgument,
  HelpContract,
  HelpFacts,
  HelpListing,
  HelpMount,
  HelpOption,
} from "#extensions/help/types";

function joinLines(lines: readonly (readonly ReportSpan[])[]): ReportSpan[] {
  return lines.flatMap((line, index) => {
    return index === 0 ? line : ["\n", ...line];
  });
}

function splitFlags(flags: string): {
  flag: string;
  placeholder?: string;
} {
  const [flag = flags, placeholder] = split(flags, / (?=[<[])/u);

  return placeholder === undefined ? { flag } : { flag, placeholder };
}

function stripBrackets(usage: string): string {
  return usage.replace(/^<(.*)>$|^\[(.*)\]$/u, "$1$2");
}

function toTrailer(rules: readonly string[]): string | undefined {
  return rules.length === 0 ? undefined : join(rules, " · ");
}

function optionField(option: HelpOption): ReportField {
  const { flag, placeholder } = splitFlags(option.flags);

  const trailer = toTrailer(listHelpRules(option));

  return {
    name: assemble(
      [styled("command", flag)],
      placeholder !== undefined && [
        " ",
        styled("muted", placeholder.replace(/^<(.*)>$/u, "$1")),
      ],
    ),
    value: option.description ?? "",
    role: "content",
    ...defined({ trailer }),
  };
}

function argumentField(argument: HelpArgument): ReportField {
  const trailer = toTrailer(listHelpRules(argument));

  return {
    name: [styled("command", stripBrackets(argument.usage))],
    value: argument.description ?? "",
    role: "content",
    ...defined({ trailer }),
  };
}

function section(
  label: string,
  fields: readonly ReportField[],
): TreeNode | undefined {
  return fields.length === 0
    ? undefined
    : {
        label,
        heading: true,
        fields,
        children: [],
      };
}

/**
 * The sections stating `facts` for a person, its closing text ending the last
 * section of fields, returned apart when it has none.
 *
 * @pure
 */
function describeSections(facts: HelpFacts): {
  sections: TreeNode[];
  note?: ReportSpan;
} {
  const sections = [
    section("arguments", map(facts.arguments, argumentField)),
    section("options", map(facts.options, optionField)),
  ].filter(isNotUndefined);

  const note = facts.after === undefined
    ? undefined
    : styled("muted", facts.after);

  const lastSection = last(sections);

  const commands = facts.subcommands.length === 0
    ? []
    : [
        {
          label: "commands",
          heading: true,
          text: flatMap(facts.subcommands, (name, index): ReportSpan[] => {
            const command = styled("command", name);

            return index === 0 ? [command] : [", ", command];
          }),
          children: [],
        },
      ];

  if (note === undefined || lastSection === undefined) {
    return {
      sections: [...sections, ...commands],
      ...defined({ note }),
    };
  }

  return {
    sections: [
      ...sections.slice(0, -1),
      { ...lastSection, text: [note] },
      ...commands,
    ],
  };
}

function describeConsider(consider: string | undefined): ReportSpan[][] {
  return consider === undefined ? [] : [[`consider: ${consider}`]];
}

function describeAliases(aliases: readonly string[]): ReportSpan[][] {
  return aliases.length === 0
    ? []
    : [[styled("muted", `aliases: ${join(aliases, ", ")}`)]];
}

function mountNode({ paths, description = "", ...facts }: HelpMount): TreeNode {
  const { sections, note } = describeSections(facts);

  const lines = assemble(
    describeConsider(facts.consider),
    describeAliases(facts.aliases),
    note !== undefined && [[note]],
  );

  return {
    tag: describeHelpPaths(paths),
    label: description,
    heading: true,
    ...(lines.length > 0 && { text: joinLines(lines) }),
    children: sections,
  };
}

function runOptionsNode(
  { program, runOptions }: HelpContract,
  isRoot: boolean,
): TreeNode {
  if (isRoot) {
    return {
      label: "run options",
      heading: true,
      fields: map(runOptions, optionField),
      text: [styled("muted", describeHelpUsage(program))],
      children: [],
    };
  }

  const flags = map(runOptions, ({ flags: written }) => {
    return last(split(splitFlags(written).flag, ", ")) ?? written;
  });

  return {
    label: "run options",
    heading: true,
    text: [
      styled("command", join(flags, " ")),
      "  ",
      styled(
        "muted",
        `apply to the whole run; full contract: ${program} --help`,
      ),
    ],
    children: [],
  };
}

function listingNode(
  listing: HelpListing,
  contract: HelpContract,
  isFirst: boolean,
): TreeNode {
  const { program } = contract;

  const isRoot = some(listing.paths, (path) => {
    return path.length === 0;
  });

  const named = map(listing.paths, (path) => {
    return path.length === 0 ? [program] : [program, ...path];
  });

  const { sections, note } = describeSections(listing);

  const usage = assemble(
    [styled("command", describeHelpPaths(named))],
    listing.usage !== "" && [" ", styled("muted", listing.usage)],
  );

  return {
    tag: isRoot ? program : describeHelpPaths(listing.paths),
    label: listing.description ?? "",
    heading: true,
    text: joinLines(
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
      isFirst &&
        listing.kind !== "forwarding" && [runOptionsNode(contract, isRoot)],
    ),
  };
}

/**
 * The tree a person reads `contract` through: per listing its usage and
 * sections, the first closing with the run options, listed in full only at
 * the program's root.
 *
 * @pure
 */
export function helpTree(contract: HelpContract): TreeEntry {
  return treeEntry(
    contract.listings.map((listing, index) => {
      return listingNode(listing, contract, index === 0);
    }),
  );
}
