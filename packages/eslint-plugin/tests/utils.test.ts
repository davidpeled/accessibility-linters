import { describe, expect, it } from "vitest";
import { presetRules } from "../src/configs/presets.js";
import type { A11yRule } from "../src/rules/index.js";
import { describeCriteria, describeCriterion, WCAG } from "../src/utils/wcag.js";
import { guidance, interpolate } from "../src/utils/messages.js";
import { ANGULAR_TEMPLATE_GUIDANCE, JSX_A11Y_GUIDANCE } from "../src/wrapped/guidance.js";
import { DEFAULT_COMPONENTS, DEFAULT_TEMPLATE_COMPONENTS } from "../src/utils/settings.js";

describe("wcag", () => {
  it("describes known and unknown criteria", () => {
    expect(describeCriterion("1.4.3")).toBe("1.4.3 Contrast (Minimum), Level AA");
    expect(describeCriterion("9.9.9")).toBe("9.9.9");
    expect(describeCriteria([])).toBe("");
    expect(describeCriteria(["2.1.1", "2.4.7"])).toBe(
      "WCAG 2.1.1 Keyboard, Level A; 2.4.7 Focus Visible, Level AA",
    );
    expect(WCAG.size).toBeGreaterThan(50);
  });
});

describe("messages", () => {
  it("joins criteria and fix, and leaves out what is empty", () => {
    expect(guidance(["1.1.1"], "add alt.")).toBe(
      "WCAG 1.1.1 Non-text Content, Level A. Fix: add alt.",
    );
    expect(guidance([], "add alt")).toBe("Fix: add alt.");
    expect(guidance(["1.1.1"], "")).toBe("WCAG 1.1.1 Non-text Content, Level A.");
  });

  it("interpolates like ESLint", () => {
    expect(interpolate("a {{ b }} {{c}} {{ d }}", { b: 1, c: "x" })).toBe("a 1 x {{ d }}");
    expect(interpolate("a {{ b }}", undefined)).toBe("a {{ b }}");
  });
});

describe("guidance tables", () => {
  const all = [
    ...Object.entries(JSX_A11Y_GUIDANCE).map(([rule, g]) => [rule, g, DEFAULT_COMPONENTS] as const),
    ...Object.entries(ANGULAR_TEMPLATE_GUIDANCE).map(
      ([rule, g]) => [rule, g, DEFAULT_TEMPLATE_COMPONENTS] as const,
    ),
  ];
  it.each(all)("%s has known criteria and a fix", (_rule, g, components) => {
    expect(g.criteria.length).toBeGreaterThan(0);
    for (const id of g.criteria) expect(WCAG.has(id)).toBe(true);
    const fix = g.fix(components);
    expect(fix.length).toBeGreaterThan(10);
    expect(fix).not.toContain("undefined");
  });
});

describe("presetRules", () => {
  const rule = (frameworks?: ("react" | "angular")[], recommended = true) =>
    ({ meta: { docs: { recommended, frameworks } } }) as unknown as A11yRule;
  const rules = {
    both: rule(),
    react: rule(["react"]),
    angular: rule(["angular"]),
    off: rule(undefined, false),
  };

  it("keeps framework rules out of other presets", () => {
    expect(presetRules(undefined, rules)).toEqual({ "a11y-gate/both": "error" });
    expect(presetRules("react", rules)).toEqual({
      "a11y-gate/both": "error",
      "a11y-gate/react": "error",
    });
    expect(presetRules("angular", rules)).toEqual({
      "a11y-gate/both": "error",
      "a11y-gate/angular": "error",
    });
  });
});
