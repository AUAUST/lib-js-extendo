import { expect, test, vi } from "vitest";

import { captureAction } from "#testing";

test("a copy of another protocol version names both when reading the context", async () => {
  vi.resetModules();

  vi.doMock("#declarations/constants", async (importOriginal) => {
    return { ...(await importOriginal<object>()), protocolVersion: 2 };
  });

  const later = await import("#declarations/operations/getRunContext.ts");

  vi.doUnmock("#declarations/constants");
  vi.resetModules();

  const { failure } = await captureAction(() => {
    later.getRunContext();
  });

  expect(failure).toMatchObject({
    message: expect.stringMatching(/protocol version 2\b.*version 1\b/u),
  });
});
