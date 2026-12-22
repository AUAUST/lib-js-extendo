/**
 * An item of the value an option or argument declared by `Input` takes: what its
 * `parse` returns, else one of its `choices`, else text.
 */
export type DeclaredItem<Input> = Input extends {
  parse(...parameters: never): infer Parsed;
}
  ? Parsed
  : Input extends { readonly choices: readonly (infer Choice)[] }
    ? Choice
    : string;
