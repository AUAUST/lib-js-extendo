import type { OptionDeclaration } from "#declarations/types/OptionDeclaration.ts";
import type { Source } from "#declarations/types/Source.ts";
import type { Output } from "#scenarios";

/**
 * A source of an extension's options, a function given directly receiving the
 * scenarios the run may print for.
 */
export type ExtensionOptions =
  | Exclude<Source<OptionDeclaration>, () => unknown>
  | ((
      output: Pick<Output, "scenarios">,
    ) => ReturnType<Extract<Source<OptionDeclaration>, () => unknown>>);
