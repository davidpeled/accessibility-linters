import path from "node:path";
import { describe, expect, it } from "vitest";
import { loadConfig, resolveConfig } from "../src/config.js";
import { listFiles } from "../src/glob.js";
import { checkStories } from "../src/story-gate.js";
import { examples, tempProject } from "./helpers.js";

describe("story gate on the examples", () => {
  it.each(["react", "angular"])("every %s design-system component has a story", (framework) => {
    const config = loadConfig(path.join(examples, framework, "design-system"));
    const result = checkStories(config, listFiles(config.cwd));
    expect(result.checked.length).toBeGreaterThanOrEqual(3);
    expect(result.missing).toEqual([]);
  });

  it("reports the React violation files, which have no stories", () => {
    const cwd = path.join(examples, "react", "design-system-violations");
    const config = resolveConfig({ framework: "react" }, cwd);
    const result = checkStories(config, listFiles(cwd));
    expect(result.missing).toContainEqual({
      component: "src/Badge.tsx",
      suggestion: "src/Badge.stories.tsx",
    });
    expect(result.missing.length).toBe(result.checked.length);
  });

  it("reports the Angular violation components, which have no stories", () => {
    const cwd = path.join(examples, "angular", "design-system-violations");
    const config = resolveConfig({ framework: "angular" }, cwd);
    const result = checkStories(config, listFiles(cwd));
    expect(result.missing).toEqual([
      { component: "src/lib/badge.component.ts", suggestion: "src/lib/badge.component.stories.ts" },
      {
        component: "src/lib/plain-input.component.ts",
        suggestion: "src/lib/plain-input.component.stories.ts",
      },
    ]);
  });
});

describe("story gate", () => {
  const project = tempProject({
    "src/Button.tsx": "",
    "src/Button.stories.tsx": "",
    "src/Card.tsx": "",
    "src/stories/Overview.stories.tsx": 'import { Card } from "../Card";',
    "src/Badge.tsx": "",
    "src/useBadge.tsx": "",
  });
  const config = resolveConfig({}, project);

  it("only checks the candidates it is given (the new files)", () => {
    expect(checkStories(config, ["src/Button.tsx", "README.md"])).toEqual({
      checked: ["src/Button.tsx"],
      missing: [],
    });
  });

  it("counts a story that imports the component", () => {
    expect(checkStories(config, ["src/Card.tsx"]).missing).toEqual([]);
  });

  it("reports a component without a story, and skips files that are not components", () => {
    expect(checkStories(config, ["src/Badge.tsx", "src/useBadge.tsx"])).toEqual({
      checked: ["src/Badge.tsx"],
      missing: [{ component: "src/Badge.tsx", suggestion: "src/Badge.stories.tsx" }],
    });
  });

  it("still matches a story it cannot read by its file name", () => {
    const read = () => {
      throw new Error("unreadable");
    };
    expect(checkStories(config, ["src/Button.tsx", "src/Card.tsx"], read).missing).toEqual([
      { component: "src/Card.tsx", suggestion: "src/Card.stories.tsx" },
    ]);
  });
});
