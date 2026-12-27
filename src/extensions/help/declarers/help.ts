import {
  annotation,
  argument,
  command,
  extension,
  option,
} from "#declarations";
import type { ChainNotes } from "#extensions/chain";

/**
 * The extension printing the contract of commands: on `--help`, through the
 * `help` command of a root group, and with the error of a group given no command.
 */
export const help = extension({
  name: "help",
  options: [
    option({
      name: "plumbing",
      type: "boolean",
      description: "with --help, also list the plumbing commands, which serve other programs",
    }),
    option({
      name: "help",
      type: "boolean",
      short: "h",
      description: "print the contract of the path it follows and of its direct subcommands, and an overview of deeper ones",
    }),
  ],
  commands: command({
    name: "help",
    description: "Print what `--help` prints for <path>, the whole program without one.",
    arguments: [
      argument({
        name: "path",
        description: "the names of a command path",
        optional: true,
        variadic: true,
      }),
    ],
    // @debt names the annotation chaining owns, since importing `chainNotes` would load another extension with this one
    annotations: [annotation<ChainNotes>("chain").write({ chainable: false })],
    async action() {
      const {
        printPathHelp,
      } = await import("#extensions/help/operations/printPathHelp.ts");

      return printPathHelp;
    },
  }),
  takeOver: {
    options: ["help"],
    answersFailure({ unnamed }) {
      return unnamed;
    },
    async engine() {
      const {
        printReachedHelp,
      } = await import("#extensions/help/operations/printReachedHelp.ts");

      return printReachedHelp;
    },
  },
});
