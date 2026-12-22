import { defined, freeze } from "@auaust/toolkit/object";

import { describeOptionFlags, type OptionDeclaration } from "#core";
import type { HelpOption } from "#extensions/help/types";

/**
 * What help states of an option, given its loaded texts.
 *
 * @pure
 */
export function describeHelpOption(
  option: OptionDeclaration,
  {
    description,
    choices,
  }: {
    description: string | undefined;
    choices: readonly string[] | undefined;
  },
): HelpOption {
  const shown = option.default !== undefined && option.default !== false;

  return freeze({
    flags: describeOptionFlags(option),
    ...defined({ description }),
    required: option.required,
    multiple: option.multiple,
    ...defined({ separator: option.separator }),
    ...(shown && { default: JSON.stringify(option.default) }),
    ...defined({ choices }),
    conflicts: freeze(
      option.conflicts.map((name) => {
        return `--${name}`;
      }),
    ),
  });
}
