import { expect, test, vi } from "vitest";

import { command, program } from "@auaust/extendo";
import { defaultExtensions } from "@auaust/extendo/extensions";
import { captureProgram } from "@auaust/extendo/testing";
import { version } from "@auaust/extendo/version";

test("prints the version it is given, listed after the separator", async () => {
  const settings = { extensions: [...defaultExtensions, version("1.2.3")] };

  const declared = program({
    root: command({ name: "cli", action: vi.fn() }),
  });

  const printed = await captureProgram(declared, ["-V"], settings);

  const help = await captureProgram(declared, ["--help"], settings);

  expect(printed.output).toBe("1.2.3\n");
  expect(help.output).toMatch(/--help[\s\S]*--next[\s\S]*--version/u);
});
