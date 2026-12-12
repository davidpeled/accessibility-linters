import { describe, expect, it } from "vitest";
import { ConfigError, loadConfig, resolveConfig } from "../src/config.js";
import { tempProject } from "./helpers.js";

describe("loadConfig", () => {
  it("uses React defaults without a config file", () => {
    const config = loadConfig(tempProject());
    expect(config).toMatchObject({
      framework: "react",
      components: ["src/**/*.{tsx,jsx}"],
      storybookDir: "storybook-static",
      baseline: "a11y-baseline.json",
      focus: true,
      concurrency: 4,
      root: "#storybook-root",
    });
    expect(config.designSystem.button).toBe("Button");
    expect(config.axe.tags).toContain("wcag22aa");
  });

  it("detects Angular from angular.json", () => {
    const config = loadConfig(tempProject({ "angular.json": "{}" }));
    expect(config.framework).toBe("angular");
    expect(config.designSystem.iconButton).toBe("ds-icon-button");
    expect(config.components).toEqual(["{src,projects}/**/*.component.ts"]);
  });

  it("reads a11y-gate.config.json and merges design system names", () => {
    const dir = tempProject({
      "a11y-gate.config.json": JSON.stringify({
        framework: "angular",
        designSystem: { button: "acme-button" },
        axe: { tags: ["wcag2a"], rules: { region: { enabled: false } } },
        concurrency: 0,
      }),
    });
    const config = loadConfig(dir);
    expect(config.designSystem.button).toBe("acme-button");
    expect(config.designSystem.link).toBe("ds-link");
    expect(config.axe).toEqual({
      tags: ["wcag2a"],
      rules: { region: { enabled: false } },
      exclude: [],
    });
    expect(config.concurrency).toBe(1);
  });

  it("resolves paths from an explicit config file's folder", () => {
    const dir = tempProject({ "ui/gate.json": "{}" });
    expect(loadConfig(dir, "ui/gate.json").cwd).toBe(`${dir}/ui`);
  });

  it("fails on a missing explicit file, invalid JSON and an unknown framework", () => {
    const dir = tempProject({ "a11y-gate.config.json": "{ nope" });
    expect(() => loadConfig(dir)).toThrow(ConfigError);
    expect(() => loadConfig(dir, "missing.json")).toThrow(/does not exist/);
    expect(() => resolveConfig({ framework: "vue" as never }, dir)).toThrow(/framework must be/);
  });
});

describe("schema.json", () => {
  it("documents every config field", async () => {
    const { readFileSync } = await import("node:fs");
    const schema = JSON.parse(readFileSync(new URL("../schema.json", import.meta.url), "utf8")) as {
      properties: Record<string, unknown>;
    };
    const config = resolveConfig({}, "/x");
    const fields = Object.keys(config).filter((key) => key !== "cwd");
    for (const field of fields) expect(Object.keys(schema.properties)).toContain(field);
    for (const example of ["react", "angular"]) {
      const file = new URL(
        `../../../examples/${example}/design-system/a11y-gate.config.json`,
        import.meta.url,
      );
      const raw = JSON.parse(readFileSync(file, "utf8")) as Record<string, unknown>;
      for (const key of Object.keys(raw)) expect(Object.keys(schema.properties)).toContain(key);
    }
  });
});
