import { vi } from "vitest";

export function forgetPackageManager() {
  for (const name of ["npm_lifecycle_event", "npm_config_user_agent"]) {
    vi.stubEnv(name, undefined);
  }
}
