import { command, program, type ProgramDeclaration } from "@auaust/extendo";

export function createFailingProgram(): ProgramDeclaration {
  return program({
    root: command({
      name: "program",
      subcommands: [
        command({
          name: "failing",
          action() {
            throw new Error("outer", { cause: new Error("inner") });
          },
        }),
      ],
    }),
  });
}
