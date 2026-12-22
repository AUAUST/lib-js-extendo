/**
 * A value, or a module whose default export it is; any other export is selected
 * by name by what loads the module.
 */
export type Loadable<T> = T | { readonly default: T };
