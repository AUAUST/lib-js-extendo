import { assign, freeze, values } from "@auaust/toolkit/object";

import { deferRejections } from "#declarations/utils/deferRejections.ts";
import type { Annotation } from "#declarations/types";

/**
 * Declares what commands may state for the extension named `extension`: `write`
 * gives the annotation a command or mount carries, `read` what one states, a
 * mount's over its command's.
 *
 * @pure
 */
export function annotation<Data extends object>(
  extension: string,
): {
  write(data: Data): Annotation;
  read(carrier: { readonly annotations: readonly Annotation[] }): Partial<Data>;
} {
  return freeze({
    /** @confined */
    write(data: Data): Annotation {
      deferRejections(values(data));

      return freeze({
        extension,
        data: freeze({ ...data }),
      });
    },
    read({ annotations }: { readonly annotations: readonly Annotation[] }) {
      const stated: Partial<Data> = {};

      for (const { extension: owner, data } of annotations) {
        if (owner === extension) {
          assign(stated, data);
        }
      }

      return stated;
    },
  });
}
