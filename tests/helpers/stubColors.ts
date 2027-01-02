import { vi } from "vitest";

export function stubColors(colored: boolean) {
  vi.stubEnv("FORCE_COLOR", colored ? "1" : undefined);
  vi.stubEnv("NO_COLOR", colored ? undefined : "1");
}
