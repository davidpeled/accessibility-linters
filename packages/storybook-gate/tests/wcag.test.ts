import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { criteriaFromAxeTags, describeCriteria, describeCriterion, WCAG } from "../src/wcag.js";
import { DEFAULT_ANGULAR_COMPONENTS, DEFAULT_REACT_COMPONENTS } from "../src/config.js";

const table = (file: string) => {
  const source = readFileSync(new URL(file, import.meta.url), "utf8");
  return source.slice(source.indexOf("const TABLE"), source.indexOf("export const WCAG"));
};

describe("wcag", () => {
  it("is the same table as eslint-plugin-a11y-gate's", () => {
    expect(table("../src/wcag.ts")).toBe(table("../../eslint-plugin/src/utils/wcag.ts"));
  });

  it("uses the same default component names as eslint-plugin-a11y-gate", () => {
    const settings = readFileSync(
      new URL("../../eslint-plugin/src/utils/settings.ts", import.meta.url),
      "utf8",
    );
    for (const [job, name] of Object.entries(DEFAULT_REACT_COMPONENTS)) {
      expect(settings).toContain(`  ${job}: "${name}",`);
    }
    for (const [job, name] of Object.entries(DEFAULT_ANGULAR_COMPONENTS)) {
      expect(settings).toContain(`  ${job}: "${name}",`);
    }
  });

  it("reads criteria from axe tags", () => {
    expect(
      criteriaFromAxeTags(["cat.color", "wcag2aa", "wcag143", "wcag21a", "wcag1411", "wcag258"]),
    ).toEqual(["1.4.3", "1.4.11", "2.5.8"]);
  });

  it("describes criteria", () => {
    expect(describeCriterion("2.5.8")).toBe("2.5.8 Target Size (Minimum), Level AA");
    expect(describeCriterion("0.0.0")).toBe("0.0.0");
    expect(describeCriteria([])).toBe("");
    expect(WCAG.get("4.1.2")?.level).toBe("A");
  });
});
