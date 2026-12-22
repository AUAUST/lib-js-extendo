import { beforeEach, expect, test, vi } from "vitest";

import { directorySource, listPrograms } from "#discovery";
import { pathExists } from "#discovery/operations/pathExists.ts";
import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";
import { getFixture } from "#tests/helpers/getFixture.ts";

vi.mock(import("#discovery/operations/pathExists.ts"), async (load) => {
  const filesystem = await load();

  return { ...filesystem, pathExists: vi.fn(filesystem.pathExists) };
});

beforeEach(() => {
  vi.mocked(pathExists).mockClear();
});

test("lists only subdirectories holding a program, without loading it", async () => {
  const project = createTemporaryProject({
    "scripts/foo/program.ts": 'throw new Error("loaded");\n',
    "scripts/shared/index.ts": "",
  });

  expect(
    await listPrograms({
      directories: [project.resolve("scripts")],
      entry: "program.ts",
      executable: "executable.ts",
    }),
  ).toStrictEqual([
    {
      name: "foo",
      file: project.resolve("scripts/foo/program.ts"),
      kind: "entry",
    },
  ]);
});

test("looks into no other subdirectory when asked for one name", async () => {
  const source = directorySource({
    directories: [getFixture("programs/scripts")],
    entry: "index.ts",
    executable: "executable.ts",
  });

  await expect(source.find?.("greet")).resolves.toMatchObject({
    name: "greet",
  });

  await expect(source.find?.("../scripts/greet")).resolves.toBeUndefined();

  expect(vi.mocked(pathExists).mock.calls).toEqual([
    [getFixture("programs/scripts/greet/index.ts")],
  ]);
});
