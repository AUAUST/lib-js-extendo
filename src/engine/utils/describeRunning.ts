import type { Resolution } from "#declarations";

/**
 * Names what a run of the program `name` awaits: its arguments until `invocation`
 * executes, then what answers it.
 *
 * @pure
 */
export function describeRunning(
  name: string,
  invocation: Resolution | undefined,
): string {
  switch (invocation?.kind) {
    case "invocation": {
      return `The ${invocation.declaration.name} command`;
    }

    case "takeOver": {
      return `The ${invocation.extension.name} extension`;
    }

    default: {
      return `Resolving the arguments of ${name}`;
    }
  }
}
