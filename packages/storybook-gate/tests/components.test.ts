import { describe, expect, it } from "vitest";
import {
  componentKey,
  importedKeys,
  isComponentFile,
  looksLikeComponent,
  suggestedStoryFile,
} from "../src/components.js";
import { resolveConfig } from "../src/config.js";

describe("componentKey", () => {
  it.each([
    ["src/Button.tsx", "src/Button"],
    ["./src/Button.stories.tsx", "src/Button"],
    ["src/Button.module.css", "src/Button"],
    ["src/Button.styles.ts", "src/Button"],
    ["src/Button.mdx", "src/Button"],
    ["lib/button/button.component.ts", "lib/button/button"],
    ["lib/button/button.component.html", "lib/button/button"],
    ["lib/button/button.component.scss", "lib/button/button"],
    ["lib/button/button.component.stories.ts", "lib/button/button"],
    ["lib/card/product-card.stories.ts", "lib/card/product-card"],
    ["Button.tsx", "Button"],
    ["src\\win\\Button.tsx", "src/win/Button"],
  ])("%s -> %s", (file, key) => {
    expect(componentKey(file)).toBe(key);
  });
});

describe("importedKeys", () => {
  it("resolves relative imports, re-exports and dynamic imports", () => {
    const source = [
      'import { Button } from "./Button";',
      "import type { Meta } from '@storybook/react-vite';",
      'import { Card } from "../card/Card.tsx";',
      'export { Icon } from "./Icon";',
      'const lazy = import("./Lazy");',
    ].join("\n");
    expect(importedKeys("./src/components/Button.stories.tsx", source)).toEqual([
      "src/components/Button",
      "src/card/Card",
      "src/components/Icon",
      "src/components/Lazy",
    ]);
  });
});

describe("components", () => {
  const react = resolveConfig({ framework: "react" }, "/x");
  const angular = resolveConfig({ framework: "angular" }, "/x");

  it("recognizes components by framework", () => {
    expect(looksLikeComponent("react", "src/Button.tsx")).toBe(true);
    expect(looksLikeComponent("react", "src/useThing.tsx")).toBe(false);
    expect(looksLikeComponent("angular", "src/a/a.component.ts")).toBe(true);
    expect(looksLikeComponent("angular", "src/a/a.service.ts")).toBe(false);
  });

  it("applies the globs and ignores", () => {
    expect(isComponentFile(react, "src/Button.tsx")).toBe(true);
    expect(isComponentFile(react, "src/Button.stories.tsx")).toBe(false);
    expect(isComponentFile(react, "src/Button.test.tsx")).toBe(false);
    expect(isComponentFile(react, "src/index.tsx")).toBe(false);
    expect(isComponentFile(react, "lib/Button.tsx")).toBe(false);
    expect(isComponentFile(angular, "projects/ui/src/a/a.component.ts")).toBe(true);
    expect(isComponentFile(angular, "src/a/a.component.spec.ts")).toBe(false);
  });

  it("suggests a story file next to the component", () => {
    expect(suggestedStoryFile("src/Badge.tsx")).toBe("src/Badge.stories.tsx");
    expect(suggestedStoryFile("src/Badge.jsx")).toBe("src/Badge.stories.jsx");
    expect(suggestedStoryFile("src/badge/badge.component.ts")).toBe(
      "src/badge/badge.component.stories.ts",
    );
  });
});
