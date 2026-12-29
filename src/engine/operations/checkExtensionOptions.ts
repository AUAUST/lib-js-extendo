import { flatMap, map } from "@auaust/toolkit/array";
import { awaitAll, awaitAllSettled } from "@auaust/toolkit/async";

import { checkDescription } from "#engine/operations/checkDescription.ts";
import { loadChoices } from "#engine/operations/loadChoices.ts";
import type { CommandMemory, ComposedProgram } from "#engine/types";

/**
 * The mistakes in what the options extensions add load, which no command's own
 * checks meet, each blaming its extension.
 */
export async function checkExtensionOptions({
  composed,
  reader,
}: {
  readonly composed: ComposedProgram;
  readonly reader: CommandMemory["reader"];
}): Promise<readonly Error[]> {
  const found = await awaitAll(
    map([...composed.options], async ([option, extension]) => {
      const [, failures] = await awaitAllSettled<unknown>([
        checkDescription(option, [], reader),
        loadChoices(reader, option, []),
      ]);

      return map(failures, (cause) => {
        return new Error(
          `The declaration of the '${extension.name}' extension is mistaken`,
          { cause },
        );
      });
    }),
  );

  return flatMap(found, (mistakes) => mistakes);
}
