import { isNotUndefined } from "@auaust/toolkit";
import { flatMap, last, map } from "@auaust/toolkit/array";
import { defined } from "@auaust/toolkit/object";

import {
  styled,
  type ReportField,
  type ReportSpan,
  type TreeNode,
} from "#entries";
import { describeHelpTrailer } from "#extensions/help/utils/describeHelpTrailer.ts";
import { helpOptionField } from "#extensions/help/utils/helpOptionField.ts";
import type { HelpArgument, HelpFacts } from "#extensions/help/types";

function stripBrackets(usage: string): string {
  return usage.replace(/^<(.*)>$|^\[(.*)\]$/u, "$1$2");
}

function argumentField(argument: HelpArgument): ReportField {
  const trailer = describeHelpTrailer(argument);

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
export function describeHelpSections(facts: HelpFacts): {
  sections: TreeNode[];
  note?: ReportSpan;
} {
  const sections = [
    section("arguments", map(facts.arguments, argumentField)),
    section("options", map(facts.options, helpOptionField)),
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
