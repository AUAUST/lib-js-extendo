import { Linter } from "eslint";
import { describe, expect, it, test } from "vitest";

import plugin, { type Rules } from "@auaust/extendo/eslint";
import { map } from "@auaust/toolkit/array";
import { repeat } from "@auaust/toolkit/string";

const config = {
  plugins: {
    extendo: plugin,
  },
  rules: {
    ...plugin.configs.recommended.rules,
    ...plugin.configs.preferences.rules,
  },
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
      "extendo/no-unusable-parameter": "error",
      "extendo/require-description": "error",
    } satisfies Rules);
  });

  it("prefers the rules on how descriptions are written", () => {
    expect(plugin.configs.preferences.rules).toEqual({
      "extendo/description-style": "error",
      "extendo/max-description-length": "error",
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

  test.each([
    `option({ name: "a", type: "boolean", description: "${repeat("a", 121)}" });`,
    `argument({ name: "a", description: \`\${deploy}${repeat("a", 121)}\` });`,
  ])("reports the long description of %s", (code) => {
    expect(report(`${imports}${code}`)).toEqual([
      "extendo/max-description-length",
    ]);
  });

  test.each([
    `option({ name: "a", type: "boolean", description: "${repeat("a", 120)}" });`,
    `option({ name: "a", type: "boolean", description: () => "${repeat("a", 121)}." });`,
  ])("accepts the length of %s", (code) => {
    expect(report(`${imports}${code}`)).toEqual([]);
  });

  it("takes the longest description allowed as an option", () => {
    const messages = new Linter().verify(
      `${imports}argument({ name: "a", description: "four" });`,
      {
        ...config,
        rules: {
          "extendo/max-description-length": ["error", 3],
        } satisfies Rules,
      },
    );

    expect(messages).toHaveLength(1);
    expect(messages[0]?.message).toContain("helpNotes");
  });

  test.each([
    [
      'declare({ description: "Greet" });',
      'declare({ description: "Greet." });',
    ],
    [
      "declare({ description: `Greet ${deploy} now` });",
      "declare({ description: `Greet ${deploy} now.` });",
    ],
    [
      'declare({ description: "greet." });',
      'declare({ description: "greet." });',
    ],
    [
      'option({ description: "who to greet." });',
      'option({ description: "who to greet" });',
    ],
    [
      "argument({ description: `The ${deploy}.` });",
      "argument({ description: `The ${deploy}` });",
    ],
  ])("reports the style of %s, fixing only its period", (code, fixed) => {
    expect(report(`${imports}${code}`)).toEqual(["extendo/description-style"]);

    expect(new Linter().verifyAndFix(`${imports}${code}`, config).output).toBe(
      `${imports}${fixed}`,
    );
  });

  test.each([
    'declare({ description: "`a` greets (see `b`)." });',
    "declare({ description: `Greet ${deploy}` });",
    'option({ description: "GitHub token" });',
    'argument({ description: "files, folders, etc." });',
  ])("accepts the style of %s", (code) => {
    expect(report(`${imports}${code}`)).toEqual([]);
  });

  const described = 'name: "a", description: "a"';

  test.each([
    `arguments: [argument({ ${described}, variadic: true }), argument({ ${described}, optional: true })]`,
    `arguments: [argument({ ${described}, optional: true }), argument({ ${described} })]`,
    `options: [option({ ${described}, conflicts: ["--b"] })]`,
    `options: option({ ${described}, conflicts: ["b", "-c"] })`,
  ])("reports the unusable parameter of %s", (parameters) => {
    expect(
      report(`${imports}declare({ description: "A.", ${parameters} });`),
    ).toEqual(["extendo/no-unusable-parameter"]);
  });

  test.each([
    `arguments: [argument({ ${described} }), argument({ ${described}, optional: true }), argument({ ${described}, variadic: true, optional: true })]`,
    `arguments: [argument({ ${described}, optional: true }), argument({ ${described}, optional: deploy })]`,
    `arguments: [argument({ ${described}, optional: true }), argument({ ${described}, ...deploy })]`,
    `arguments: [argument({ ${described}, variadic: true }), ...deploy]`,
    `arguments: [argument({ ${described}, variadic: true }), deploy]`,
    `options: [option({ ${described}, conflicts: ["quiet"] })]`,
    `options: [option({ ${described}, conflicts: ["--b"] })], ...deploy`,
  ])("accepts the parameters of %s", (parameters) => {
    expect(
      report(`${imports}declare({ description: "A.", ${parameters} });`),
    ).toEqual([]);
  });

  it("accepts any conflict of an extension's option, which the engine never checks", () => {
    expect(
      report(`${imports}option({ ${described}, conflicts: ["--b"] });`),
    ).toEqual([]);
  });
});
