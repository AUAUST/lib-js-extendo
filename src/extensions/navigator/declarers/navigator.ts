import { extension } from "#declarations";

/**
 * The extension opening a navigator of the program's commands at a group given
 * no command, when a person watches the run.
 */
export const navigator = extension({
  name: "navigator",
  redirect: {
    async engine() {
      const {
        navigatorEngine,
      } = await import("#extensions/navigator/adapters/navigatorEngine.ts");

      return navigatorEngine;
    },
  },
});
