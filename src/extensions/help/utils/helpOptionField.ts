import { assemble } from "@auaust/toolkit/array";
import { defined } from "@auaust/toolkit/object";

import { styled, type ReportField } from "#entries";
import { describeHelpTrailer } from "#extensions/help/utils/describeHelpTrailer.ts";
import { splitHelpFlags } from "#extensions/help/utils/splitHelpFlags.ts";
import type { HelpOption } from "#extensions/help/types";

/**
 * The field stating `option` for a person.
 *
 * @pure
 */
export function helpOptionField(option: HelpOption): ReportField {
  const { flag, placeholder } = splitHelpFlags(option.flags);

  const trailer = describeHelpTrailer(option);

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
