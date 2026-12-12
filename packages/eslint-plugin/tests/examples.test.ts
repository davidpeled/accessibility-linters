import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import templateParser from "@angular-eslint/template-parser";
import tsParser from "@typescript-eslint/parser";
import { ESLint, type Linter } from "eslint";
import { describe, expect, it } from "vitest";
import plugin from "../src/index.js";
import { ownRules } from "../src/rules/index.js";
import type { Framework } from "../src/utils/create-rule.js";

const examples = fileURLToPath(new URL("../../../examples/", import.meta.url));

interface Example {
  framework: Framework;
  files: string[];
  expect: RegExp;
}

const EXAMPLES: Example[] = [
  { framework: "react", files: ["**/*.ts", "**/*.tsx"], expect: /^\/\/ expect: (.+)$/gm },
  {
    framework: "angular",
    files: ["**/*.ts", "**/*.html"],
    expect: /^(?:\/\/|<!--) expect: (.+?)(?: -->)?$/gm,
  },
];

/** Every own rule that applies to `framework`, whether or not its preset turns it on. */
const frameworkRules = (framework: Framework): string[] =>
  Object.entries(ownRules)
    .filter(([, rule]) => rule.meta.docs?.frameworks?.includes(framework) ?? true)
    .map(([name]) => `a11y-gate/${name}`)
    .sort();

function createLinter(example: Example): ESLint {
  return new ESLint({
    cwd: `${examples}${example.framework}`,
    overrideConfigFile: true,
    errorOnUnmatchedPattern: false,
    overrideConfig: [
      {
        files: ["**/*.ts", "**/*.tsx"],
        languageOptions: { parser: tsParser, parserOptions: { ecmaFeatures: { jsx: true } } },
      },
      { files: ["**/*.html"], languageOptions: { parser: templateParser } },
      plugin.configs[example.framework] as Linter.Config,
    ],
  });
}

describe.each(EXAMPLES)("$framework examples", (example) => {
  const root = `${examples}${example.framework}/`;
  const expectedRules = (filePath: string): string[] =>
    [...readFileSync(filePath, "utf8").matchAll(example.expect)]
      .flatMap((match) => match[1]!.split(/,\s*/))
      .sort();
  const lint = (folder: string) =>
    createLinter(example).lintFiles(example.files.map((pattern) => `${folder}/src/${pattern}`));

  it("the design system passes every rule", async () => {
    const results = await lint("design-system");
    expect(results.length).toBeGreaterThanOrEqual(6);
    const problems = results.flatMap((result) =>
      result.messages.map(
        (message) => `${result.filePath}: ${message.ruleId ?? "parse"} ${message.message}`,
      ),
    );
    expect(problems).toEqual([]);
  });

  describe("violations", async () => {
    const results = await lint("design-system-violations");

    it("cover every own rule that applies to the framework, and wrapped rules", () => {
      const covered = new Set(results.flatMap((result) => expectedRules(result.filePath)));
      expect(
        [...covered].filter((rule) => frameworkRules(example.framework).includes(rule)).sort(),
      ).toEqual(frameworkRules(example.framework));
      const prefix = example.framework === "react" ? "a11y-gate/jsx-a11y/" : "a11y-gate/template/";
      expect([...covered].filter((rule) => rule.startsWith(prefix)).length).toBeGreaterThanOrEqual(
        3,
      );
    });

    it.each(results.map((result) => [result.filePath.slice(root.length), result] as const))(
      "%s reports exactly its expected rules, each with a WCAG criterion and a fix",
      (_name, result) => {
        const expected = expectedRules(result.filePath);
        expect(expected.length).toBeGreaterThan(0);
        expect(
          [...new Set(result.messages.map((message) => message.ruleId ?? "parse"))].sort(),
        ).toEqual(expected);
        for (const message of result.messages)
          expect(message.message).toMatch(/WCAG \d\.\d+\.\d+ .+ Fix: /);
      },
    );
  });
});
