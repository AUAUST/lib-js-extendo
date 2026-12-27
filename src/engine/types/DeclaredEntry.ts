import type { CommandDeclaration, UnavailableCommand } from "#declarations";

/**
 * What an entry of a group turns out to be once its mount is checked and loaded.
 */
export type DeclaredEntry =
  | { readonly kind: "available"; readonly command: CommandDeclaration }
  | { readonly kind: "unavailable"; readonly command: UnavailableCommand };
