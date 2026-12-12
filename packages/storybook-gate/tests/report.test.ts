import { describe, expect, it } from "vitest";
import type { Violation } from "../src/render.js";
import {
  annotations,
  formatMissingStories,
  formatViolations,
  markdownSummary,
  storyAnnotations,
  summaryLine,
} from "../src/report.js";

const violation: Violation = {
  storyId: "button--low-contrast",
  story: "Button / Low contrast",
  file: "src/Button.stories.tsx",
  rule: "color-contrast",
  source: "axe",
  impact: "serious",
  target: "button",
  html: "<button>",
  message: "Contrast is 2.3: 1 | low",
  criteria: ["1.4.3"],
  fix: "use tokens",
  helpUrl: "https://example.com/cc",
};

describe("report", () => {
  it("groups violations by story with the WCAG criterion and fix", () => {
    expect(formatViolations([violation, { ...violation, impact: null, helpUrl: null }])).toBe(
      [
        "✗ Button / Low contrast (button--low-contrast)  src/Button.stories.tsx",
        "  color-contrast [serious]: Contrast is 2.3: 1 | low",
        "    at button",
        "    WCAG 1.4.3 Contrast (Minimum), Level AA. Fix: use tokens.",
        "    https://example.com/cc",
        "  color-contrast: Contrast is 2.3: 1 | low",
        "    at button",
        "    WCAG 1.4.3 Contrast (Minimum), Level AA. Fix: use tokens.",
        "",
      ].join("\n"),
    );
  });

  it("escapes GitHub annotations", () => {
    expect(annotations([{ ...violation, file: "a,b:c.tsx" }])).toEqual([
      "::error file=a%2Cb%3Ac.tsx,title=a11y color-contrast (button--low-contrast)::Contrast is 2.3: 1 | low%0AAt button%0AWCAG 1.4.3 Contrast (Minimum), Level AA. Fix: use tokens.",
    ]);
    expect(
      storyAnnotations([{ component: "src/Badge.tsx", suggestion: "src/Badge.stories.tsx" }]),
    ).toEqual([
      "::error file=src/Badge.tsx,title=a11y story required::New component without a story. Add src/Badge.stories.tsx so the rendered accessibility check can see it.",
    ]);
  });

  it("summarizes a run", () => {
    const base = {
      checked: 4,
      added: [],
      known: [],
      fixed: [],
      baselineFile: "a11y-baseline.json",
      updated: false,
    };
    expect(summaryLine(base)).toBe("✓ No new accessibility violations in 4 stories.");
    expect(
      summaryLine({
        ...base,
        added: [violation],
        known: [violation],
        fixed: [{ storyId: "x", rule: "r", target: "t" }],
      }),
    ).toBe(
      "✗ 1 new accessibility violation(s) in 1 of 4 stories; 1 known in a11y-baseline.json; 1 baseline entry is fixed: run with --update-baseline to remove them.",
    );
    expect(summaryLine({ ...base, fixed: [violation, violation] })).toContain(
      "2 baseline entries are fixed",
    );
    expect(summaryLine({ ...base, known: [violation], updated: true })).toBe(
      "✓ No new accessibility violations in 4 stories; 1 known in a11y-baseline.json; a11y-baseline.json updated.",
    );
    const markdown = markdownSummary({ ...base, added: [violation] });
    expect(markdown).toContain(
      "| Button / Low contrast | `color-contrast` | `button` | Contrast is 2.3: 1 \\| low WCAG 1.4.3",
    );
    expect(markdownSummary(base)).not.toContain("| Story |");
  });

  it("lists components without stories", () => {
    expect(formatMissingStories([], 3)).toBe("✓ Every new component has a story (3 checked).");
    expect(
      formatMissingStories(
        [{ component: "src/Badge.tsx", suggestion: "src/Badge.stories.tsx" }],
        1,
      ),
    ).toContain("  src/Badge.tsx: add src/Badge.stories.tsx");
  });
});
