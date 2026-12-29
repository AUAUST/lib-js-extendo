import { map } from "@auaust/toolkit/array";

import { styled, type TreeNode } from "#entries";
import { describeHelpUsage } from "#extensions/help/utils/describeHelpUsage.ts";
import { describeRunOptionNames } from "#extensions/help/utils/describeRunOptionNames.ts";
import { helpOptionField } from "#extensions/help/utils/helpOptionField.ts";
import type { HelpOutline } from "#extensions/help/types";

/**
 * The node of the run options: each in full at the program's root,
 * else their names.
 *
 * @pure
 */
export function helpRunOptionsNode(
  program: string,
  { isRoot, runOptions }: HelpOutline,
): TreeNode {
  if (isRoot) {
    return {
      label: "run options",
      heading: true,
      fields: map(runOptions, helpOptionField),
      text: [styled("muted", describeHelpUsage(program))],
      children: [],
    };
  }

  const { names, note } = describeRunOptionNames({ program, runOptions });

  return {
    label: "run options",
    heading: true,
    text: [styled("command", names), "  ", styled("muted", note)],
    children: [],
  };
}
