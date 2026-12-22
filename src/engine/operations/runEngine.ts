import { callLazy } from "#engine/operations/callLazy.ts";
import type { ExtensionDeclaration, Lazy } from "#declarations";

/**
 * Calls `engine`, one of `extension`, with `request`; when it returns a function,
 * or a module whose default export is one, it loaded the engine, called in turn.
 *
 * @throws {TypeError} When the engine is, or loads a module holding, no function.
 * @throws {unknown} What the engine throws.
 */
export async function runEngine<Request>(
  { name }: ExtensionDeclaration,
  engine: Lazy<(request: Request) => unknown, [request: Request]>,
  request: Request,
): Promise<void> {
  const loaded = await callLazy(
    engine,
    [request],
    `An engine of the ${name} extension`,
  );

  await loaded?.(request);
}
