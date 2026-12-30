import { assemble, flatMap, map } from "@auaust/toolkit/array";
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

function fieldsSection(
  label: string,
  fields: readonly ReportField[],
): TreeNode[] {
  return fields.length === 0
    ? []
    : [
        {
          label,
          heading: true,
          fields,
          children: [],
        },
      ];
}

function textSection(label: string, text: readonly ReportSpan[]): TreeNode {
  return {
    label,
    heading: true,
    text,
    children: [],
  };
}

function describeCommands(names: readonly string[]): ReportSpan[] {
  return flatMap(names, (name, index): ReportSpan[] => {
    const command = styled("command", name);

    return index === 0 ? [command] : [", ", command];
  });
}

/**
 * The sections stating `facts` for a person, its closing text last in
 * one of its own.
 *
 * @pure
 */
export function describeHelpSections(facts: HelpFacts): TreeNode[] {
  return assemble(
    fieldsSection("arguments", map(facts.arguments, argumentField)),
    fieldsSection("options", map(facts.options, helpOptionField)),
    facts.subcommands.length > 0 && [
      textSection("commands", describeCommands(facts.subcommands)),
    ],
    facts.after !== undefined && [
      textSection("notes", [styled("muted", facts.after)]),
    ],
  );
}
