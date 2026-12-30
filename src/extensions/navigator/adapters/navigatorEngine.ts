import { isWatched } from "#extensions/navigator/operations/isWatched.ts";
import type { RedirectEngine } from "#declarations";

/**
 * Answers a run given no command with the one a person watching it chooses,
 * loading what asks them only then.
 */
export const navigatorEngine: RedirectEngine = {
  answers: isWatched,
  async redirect(request) {
    const {
      navigate,
    } = await import("#extensions/navigator/operations/navigate.ts");

    return navigate(request);
  },
};
