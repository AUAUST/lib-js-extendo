import { map } from "@auaust/toolkit/array";
import { defined, freeze } from "@auaust/toolkit/object";

import { describeOptionFlags } from "#engine";
import type { OptionDeclaration } from "#declarations";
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
    required: option.required,
    multiple: option.multiple,
    conflicts: freeze(
      map(option.conflicts, (name) => {
        return `--${name}`;
      }),
    ),
    ...defined({
      description,
      separator: option.separator,
      default: shown ? JSON.stringify(option.default) : undefined,
      choices,
    }),
  });
}
