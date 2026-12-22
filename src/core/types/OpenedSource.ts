import type { SourceList } from "#core/apis";

/**
 * What a source holds once loaded: one value, or a list of further sources.
 */
export type OpenedSource =
  | { readonly kind: "value"; readonly value: unknown }
  | { readonly kind: "list"; readonly list: SourceList };
