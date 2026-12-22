import { extension, option, type ExtensionDeclaration } from "#declarations";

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
      async engine() {
        const {
          versionPrinter,
        } = await import("#extensions/version/operations/versionPrinter.ts");

        return versionPrinter(value);
      },
    },
  });
}
