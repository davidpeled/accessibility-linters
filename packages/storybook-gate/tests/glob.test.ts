import { describe, expect, it } from "vitest";
import { globToRegExp, listFiles, matchesAny } from "../src/glob.js";
import { tempProject } from "./helpers.js";

describe("globToRegExp", () => {
  it.each([
    ["src/**/*.tsx", "src/Button.tsx", true],
    ["src/**/*.tsx", "src/a/b/Button.tsx", true],
    ["src/**/*.tsx", "lib/Button.tsx", false],
    ["src/*.tsx", "src/a/Button.tsx", false],
    ["**/*.stories.*", "src/a/Button.stories.tsx", true],
    ["**/*.stories.*", "Button.stories.ts", true],
    ["src/**/*.{ts,tsx}", "src/x.ts", true],
    ["src/**/*.{ts,tsx}", "src/x.js", false],
    ["{src,projects}/**/*.component.ts", "projects/ui/a.component.ts", true],
    ["**/index.{ts,tsx,js,jsx}", "src/index.tsx", true],
    ["src/Butt?n.tsx", "src/Button.tsx", true],
    [".storybook/**", ".storybook/main.ts", true],
    ["a{b", "a{b", true],
    ["src/**", "src/a/b.css", true],
    ["**/*.{test,spec}.*", "src/a.spec.ts", true],
    ["a/(b)+.ts", "a/(b)+.ts", true],
  ])("%s ~ %s is %s", (glob, file, expected) => {
    expect(globToRegExp(glob).test(file)).toBe(expected);
  });

  it("matches any of several globs", () => {
    expect(matchesAny("src/a.ts", ["lib/**", "src/**"])).toBe(true);
    expect(matchesAny("src/a.ts", [])).toBe(false);
  });
});

describe("listFiles", () => {
  it("lists files, skipping dependency, build and given folders", () => {
    const dir = tempProject({
      "src/a.ts": "",
      "src/b/c.tsx": "",
      "node_modules/x/index.js": "",
      "dist/a.js": "",
      "storybook-static/index.json": "",
      ".git/HEAD": "",
    });
    expect(listFiles(dir, ["storybook-static"])).toEqual(["src/a.ts", "src/b/c.tsx"]);
  });
});
