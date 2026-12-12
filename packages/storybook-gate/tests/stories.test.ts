import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { loadConfig, resolveConfig } from "../src/config.js";
import { parseIndex, storiesInScope, type Story } from "../src/stories.js";
import { examples, storybookStatic } from "./helpers.js";

const story = (id: string, importPath: string, tags: string[] = []): Story => ({
  id,
  title: id,
  name: id,
  importPath,
  tags,
});

describe("parseIndex", () => {
  it("reads stories and leaves docs pages out", () => {
    const stories = parseIndex(readFileSync(path.join(storybookStatic, "index.json"), "utf8"));
    expect(stories.map((s) => s.id)).not.toContain("button--docs");
    expect(stories.find((s) => s.id === "button--primary")).toEqual({
      id: "button--primary",
      title: "Button",
      name: "Primary",
      importPath: "src/components/Button.stories.tsx",
      tags: ["story"],
    });
  });

  it("reads Storybook 6 `stories` and fills in missing fields", () => {
    expect(
      parseIndex(JSON.stringify({ v: 3, stories: { a: { id: "a" }, b: { title: "no id" } } })),
    ).toEqual([{ id: "a", title: "a", name: "a", importPath: "", tags: [] }]);
    expect(parseIndex("{}")).toEqual([]);
  });
});

describe("storiesInScope (React example)", () => {
  const config = loadConfig(path.join(examples, "react", "design-system"));
  const stories = [
    story("button--primary", "src/components/Button.stories.tsx"),
    story("icon-button--close", "src/components/IconButton.stories.tsx"),
    story("product-card--default", "src/components/ProductCard.stories.tsx"),
    story("text-field--empty", "src/components/TextField.stories.tsx"),
    story("wip--draft", "src/components/Button.stories.tsx", ["skip-a11y"]),
  ];
  const ids = (changed: string[] | null) =>
    storiesInScope(config, stories, changed).stories.map((s) => s.id);

  it("selects every story without a list of changes, except skipped ones", () => {
    expect(ids(null)).toEqual([
      "button--primary",
      "icon-button--close",
      "product-card--default",
      "text-field--empty",
    ]);
  });

  it("selects the stories of a changed component", () => {
    expect(ids(["src/components/TextField.tsx"])).toEqual(["text-field--empty"]);
  });

  it("selects stories that render the changed component through their imports", () => {
    expect(ids(["src/components/IconButton.tsx"])).toEqual(["icon-button--close"]);
    expect(ids(["src/components/ProductCard.tsx", "README.md"])).toEqual(["product-card--default"]);
  });

  it("selects a story whose own file changed", () => {
    expect(ids(["src/components/Button.stories.tsx"])).toEqual(["button--primary"]);
  });

  it("selects everything when Storybook's config changed", () => {
    const scope = storiesInScope(config, stories, [".storybook/main.ts"]);
    expect(scope.stories).toHaveLength(4);
    expect(scope.reason).toBe("every story (.storybook/main.ts changed)");
  });

  it("selects nothing for unrelated changes", () => {
    expect(storiesInScope(config, stories, ["docs/README.md"])).toEqual({
      stories: [],
      reason: "1 changed file(s)",
    });
  });
});

describe("storiesInScope (Angular example)", () => {
  const config = loadConfig(path.join(examples, "angular", "design-system"));
  const stories = [
    story("button--primary", "src/lib/button/button.component.stories.ts"),
    story("product-card--default", "src/lib/product-card/product-card.stories.ts"),
    story("gone--story", "src/lib/gone/gone.stories.ts"),
  ];

  it("maps a template or style change to the component's stories", () => {
    expect(
      storiesInScope(config, stories, ["src/lib/button/button.component.html"]).stories.map(
        (s) => s.id,
      ),
    ).toEqual(["button--primary"]);
    expect(
      storiesInScope(config, stories, [
        "src/lib/product-card/product-card.component.ts",
      ]).stories.map((s) => s.id),
    ).toEqual(["product-card--default"]);
  });

  it("matches a story file that is not on disk by its key", () => {
    const empty = resolveConfig({}, "/nowhere");
    expect(
      storiesInScope(empty, stories, ["src/lib/gone/gone.ts"]).stories.map((s) => s.id),
    ).toEqual(["gone--story"]);
  });
});
