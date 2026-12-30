import type { LoadedDeclarations } from "#declarations";
import type { Declared } from "#extensions/navigator/types/Declared.ts";
import type { Navigation } from "#extensions/navigator/types/Navigation.ts";
import type { Place } from "#extensions/navigator/types/Place.ts";

/**
 * What a person fills in to run the command at `place`.
 */
export interface Form {
  readonly place: Place;
  readonly declared: LoadedDeclarations;
  readonly descriptions: ReadonlyMap<Declared, string>;
  readonly navigation: Navigation;
}
