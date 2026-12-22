import {
  extension,
  getRunContext,
  option,
  type ExtensionDeclaration,
} from "#core";

/**
 * Declares the extension printing `value` on `--version`.
 *
 * @confined
 */
export function version(value: string): ExtensionDeclaration {
  return extension({
    name: "version",
    options: option({
      name: "version",
      type: "boolean",
      short: "V",
      description: "print the version",
    }),
    takeOver: {
      options: ["version"],
      /** @effectful */
      engine() {
        getRunContext().reporter.log(value);
      },
    },
  });
}
