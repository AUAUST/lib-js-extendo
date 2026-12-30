import type { Succession } from "#engine/apis";
import type { HandOver } from "#engine/types";

/**
 * Creates the succession of a run `handOver` may hand over, none without it.
 *
 * @pure
 */
export function createSuccession(handOver: HandOver | undefined): Succession {
  let successor: (() => Promise<void>) | undefined;

  function isFound() {
    return successor !== undefined;
  }

  return {
    /** @effectful */
    async isHandedOver(request) {
      successor = await handOver?.(request);

      return isFound();
    },
    isFound,
    /** @effectful */
    async run() {
      await successor?.();
    },
  };
}
