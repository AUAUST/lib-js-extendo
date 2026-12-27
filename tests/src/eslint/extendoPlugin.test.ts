import { Linter } from "eslint";
import { describe, expect, it, test } from "vitest";

import plugin, { type Rules } from "@auaust/extendo/eslint";
import { map } from "@auaust/toolkit/array";

const config = {
  plugins: {
    extendo: plugin,
  },
  rules: plugin.configs.recommended.rules,
} satisfies Linter.Config;

function report(code: string): (string | null)[] {
  return map(new Linter().verify(code, config), ({ ruleId }) => ruleId);
}

const eager = ["extendo/no-eager-action"];
const undescribed = ["extendo/require-description"];

const imports = `
  import * as extendo from "@auaust/extendo";
  import { argument, command as declare, forwardingCommand, getReporter, option } from "@auaust/extendo";
  import { deploy } from "./deploy.js";
`;

describe("extendoPlugin", () => {
  it("recommends each of its rules as an error", () => {
    expect(plugin.configs.recommended.rules).toEqual({
      "extendo/no-eager-action": "error",
      "extendo/require-description": "error",
    } satisfies Rules);
  });

  test.each([
    'declare({ name: "a", description: "A.", action: () => deploy() });',
    'declare({ name: "a", description: "A.", action() { deploy(); } });',
    'declare({ name: "a", description: "A.", action: deploy });',
    'declare({ name: "a", description: "A.", action: run }); function run() { deploy(); }',
    'forwardingCommand({ name: "a", description: "A.", action: (args) => deploy(args) });',
    'extendo.command({ name: "a", description: "A.", action: () => deploy() });',
  ])("reports the eager action of %s", (code) => {
    expect(report(`${imports}${code}`)).toEqual(eager);
  });

  test.each([
    'declare({ name: "a", description: "A.", action: () => import("./a.js") });',
    'declare({ name: "a", description: "A.", async action() { const { a } = await import("./a.js"); return deploy(a); } });',
    'declare({ name: "a", description: "A.", action() { getReporter().log("a"); } });',
    'declare({ name: "a", description: "A.", action(deploy) { deploy(); } });',
    'declare({ name: "a", description: deploy.description, action() {} });',
  ])("accepts the action of %s", (code) => {
    expect(report(`${imports}${code}`)).toEqual([]);
  });

  test.each([
    'declare({ name: "a" });',
    'forwardingCommand({ name: "a", action() {} });',
    'option({ name: "a", type: "boolean" });',
    'argument({ name: "a" });',
    'extendo.option({ name: "a", type: "boolean" });',
  ])("reports the missing description of %s", (code) => {
    expect(report(`${imports}${code}`)).toEqual(undescribed);
  });

  test.each([
    'option({ ...shared, name: "a", type: "boolean" });',
    "option(shared);",
    'function f(option) { option({ name: "a" }); }',
  ])("accepts %s", (code) => {
    expect(report(`${imports}${code}`)).toEqual([]);
  });

  it("ignores a declarer of another package", () => {
    expect(
      report('import { command } from "other"; command({ name: "a" });'),
    ).toEqual([]);
  });
});
