import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import plugin, { rules, WCAG } from "../src/index.js";
import { ownRules } from "../src/rules/index.js";

const ownNames = Object.keys(ownRules);
const wrappedNames = Object.keys(rules).filter((name) => !(name in ownRules));
const docsDir = new URL("../../../docs/eslint-plugin/rules/", import.meta.url);
const wrappedDoc = readFileSync(
  new URL("../../../docs/eslint-plugin/wrapped-rules.md", import.meta.url),
  "utf8",
);
const testsDir = new URL("./rules/", import.meta.url);
const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");

const enabled = (preset: "recommended" | "react" | "angular"): string[] =>
  Object.keys(plugin.configs[preset].rules ?? {})
    .map((key) => key.replace(/^a11y-gate\//, ""))
    .sort();

describe("plugin", () => {
  it("exposes name and version metadata", () => {
    expect(plugin.meta.name).toBe("eslint-plugin-a11y-gate");
    expect(plugin.meta.version).toEqual(expect.any(String));
  });

  it.each(["recommended", "react", "angular"] as const)(
    "exposes a %s flat config that registers the plugin",
    (preset) => {
      expect(plugin.configs[preset].plugins).toEqual({ "a11y-gate": plugin });
      expect(plugin.configs[preset].name).toBe(`a11y-gate/${preset}`);
      expect(plugin.configs[preset]).toBe(plugin.configs[preset]);
      for (const name of enabled(preset)) expect(Object.keys(rules)).toContain(name);
    },
  );

  it("splits the wrapped rules by framework", () => {
    expect(enabled("recommended")).toEqual([...ownNames].sort());
    expect(enabled("react")).toContain("jsx-a11y/alt-text");
    expect(enabled("react")).not.toContain("template/alt-text");
    expect(enabled("angular")).toContain("template/alt-text");
    expect(enabled("angular")).not.toContain("jsx-a11y/alt-text");
    for (const name of enabled("recommended")) {
      expect(enabled("react")).toContain(name);
      expect(enabled("angular")).toContain(name);
    }
  });
});

describe("every own rule", () => {
  const docs = readdirSync(docsDir).filter((f) => f.endsWith(".md"));
  const tests = readdirSync(testsDir).filter((f) => f.endsWith(".test.ts"));

  it.each(ownNames)("%s has docs, a test, a README row, criteria and meta", (name) => {
    expect(docs).toContain(`${name}.md`);
    expect(tests).toContain(`${name}.test.ts`);
    expect(readme).toContain(`[\`${name}\`]`);
    expect(readFileSync(new URL(`${name}.md`, docsDir), "utf8")).toMatch(
      new RegExp(`^# a11y-gate/${name}\\n`),
    );
    const docsMeta = ownRules[name]?.meta.docs;
    expect(docsMeta?.description).toBeTruthy();
    expect(docsMeta?.criteria?.length).toBeGreaterThan(0);
  });
});

describe("every wrapped rule", () => {
  it.each(wrappedNames)("%s has a row in wrapped-rules.md and known WCAG criteria", (name) => {
    expect(wrappedDoc).toMatch(new RegExp(`\\| \`${name}\`\\s+\\|`));
    const criteria = rules[name]?.meta.docs?.criteria ?? [];
    expect(criteria.length).toBeGreaterThan(0);
    for (const id of criteria) expect(WCAG.has(id)).toBe(true);
  });
});
