import { readFileSync } from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { resolveConfig } from "../src/config.js";
import { axeViolations, checkStories, fixFor, guidance, type Violation } from "../src/render.js";
import { serveStatic, type StaticServer } from "../src/server.js";
import { parseIndex } from "../src/stories.js";
import { executablePath, storybookStatic } from "./helpers.js";

const config = resolveConfig(
  { timeout: 1_000, fixes: { "button-name": "use <IconButton label>" } },
  "/x",
);
const stories = parseIndex(readFileSync(path.join(storybookStatic, "index.json"), "utf8"));
const byId = (id: string) => stories.find((story) => story.id === id)!;

describe("fixes", () => {
  it("prefers the configured fix, then the default, then the help page", () => {
    expect(fixFor(config, "button-name", null)).toBe("use <IconButton label>");
    expect(fixFor(config, "image-alt", null)).toBe('use <Image> with alt (alt="" when decorative)');
    expect(fixFor(config, "some-rule", "https://x/y")).toBe("see https://x/y");
    expect(fixFor(config, "some-rule", null)).toBe("see the rule's documentation");
    const angular = resolveConfig({ framework: "angular" }, "/x");
    expect(fixFor(angular, "label", null)).toContain("<ds-text-field>");
  });

  it("writes the guidance line", () => {
    expect(guidance({ criteria: ["1.4.3"], fix: "use tokens." })).toBe(
      "WCAG 1.4.3 Contrast (Minimum), Level AA. Fix: use tokens.",
    );
    expect(guidance({ criteria: [], fix: "fix the story" })).toBe("Fix: fix the story.");
  });

  it("turns axe results into violations", () => {
    const [violation] = axeViolations(config, byId("button--primary"), [
      {
        id: "color-contrast",
        impact: "serious",
        tags: ["wcag2aa", "wcag143"],
        help: "Elements must meet minimum color contrast ratio thresholds",
        helpUrl: "https://dequeuniversity.com/rules/axe/4.14/color-contrast",
        nodes: [
          {
            target: [["my-frame", "button"], ".x"],
            html: "<button>",
            failureSummary:
              "Fix any of the following:\n  Element has insufficient color contrast of 2.3",
          },
        ],
      },
      { id: "x", tags: [], help: "Help", helpUrl: "u", nodes: [{ target: ["a"], html: "" }] },
    ]);
    expect(violation).toMatchObject({
      storyId: "button--primary",
      story: "Button / Primary",
      file: "src/components/Button.stories.tsx",
      rule: "color-contrast",
      source: "axe",
      impact: "serious",
      target: "my-frame >>> button .x",
      message:
        "Elements must meet minimum color contrast ratio thresholds: Element has insufficient color contrast of 2.3",
      criteria: ["1.4.3"],
    });
  });
});

describe("rendered checks in Chromium", () => {
  let server: StaticServer;
  let violations: Violation[];
  const ids = [
    "button--primary",
    "button--low-contrast",
    "icon-button--unlabeled",
    "icon-button--labeled",
    "focus--no-ring",
    "focus--trap",
    "focus--modal",
    "broken--throws",
    "broken--empty",
    "play--leaves-focus",
    "play--opens-menu",
    "play--throws",
    "play--never-ends",
  ];
  const found = (id: string) => violations.filter((v) => v.storyId === id).map((v) => v.rule);

  beforeAll(async () => {
    server = await serveStatic(storybookStatic);
    const done: string[] = [];
    violations = await checkStories(config, ids.map(byId), {
      url: server.url,
      ...(executablePath ? { executablePath } : {}),
      onStory: (story, _v, count, total) => done.push(`${story.id} ${count}/${total}`),
    });
    expect(done).toHaveLength(ids.length);
  });
  afterAll(() => server.close());

  it("passes accessible stories", () => {
    expect(found("button--primary")).toEqual([]);
    expect(found("icon-button--labeled")).toEqual([]);
    expect(found("focus--modal")).toEqual([]);
  });

  it("finds contrast and name problems static checks cannot see", () => {
    expect(found("button--low-contrast")).toEqual(["color-contrast"]);
    const name = violations.find((v) => v.storyId === "icon-button--unlabeled")!;
    expect(name).toMatchObject({
      rule: "button-name",
      criteria: ["4.1.2"],
      fix: "use <IconButton label>",
    });
  });

  it("finds invisible focus and keyboard traps by tabbing", () => {
    expect(violations.find((v) => v.storyId === "focus--no-ring")).toMatchObject({
      rule: "focus-visible",
      source: "keyboard",
      target: "#storybook-root > button:nth-of-type(2)",
      criteria: ["2.4.7"],
    });
    expect(violations.find((v) => v.storyId === "focus--trap")).toMatchObject({
      rule: "keyboard-trap",
      target: "#trap",
      criteria: ["2.1.2"],
    });
  });

  it("reports stories that throw or never render", () => {
    expect(violations.find((v) => v.storyId === "broken--throws")?.message).toBe(
      "TypeError: props.items is undefined",
    );
    expect(violations.find((v) => v.storyId === "broken--empty")?.message).toMatch(
      /did not render/,
    );
  });

  it("waits for the play function before it presses Tab", async () => {
    const patient = resolveConfig({ timeout: 15_000 }, "/x");
    const result = await checkStories(patient, [byId("play--moves-focus")], {
      url: server.url,
      ...(executablePath ? { executablePath } : {}),
    });
    expect(result).toEqual([]);
  });

  it("tabs from the first element, wherever the play function left focus", () => {
    expect(violations.filter((v) => v.storyId === "play--leaves-focus")).toMatchObject([
      { rule: "focus-visible", target: "#storybook-root > button:nth-of-type(1)" },
    ]);
  });

  it("checks the state the play function leaves", () => {
    expect(found("play--opens-menu")).toEqual(["button-name"]);
  });

  it("reports play functions that throw or never finish", () => {
    const error = (id: string) => violations.filter((v) => v.storyId === id);
    expect(error("play--throws")).toMatchObject([
      { rule: "story-error", message: "Error: Unable to find role=tab" },
    ]);
    expect(error("play--never-ends")).toMatchObject([
      {
        rule: "story-error",
        message: "The story's play function did not finish within 1000 ms.",
      },
    ]);
  });

  it("returns nothing for no stories", async () => {
    expect(await checkStories(config, [], { url: server.url })).toEqual([]);
  });

  it("runs only axe when keyboard checks are off, with excluded selectors and rule switches", async () => {
    const quiet = resolveConfig(
      {
        focus: false,
        axe: { exclude: ["button"], rules: { "color-contrast": { enabled: false } } },
      },
      "/x",
    );
    const result = await checkStories(
      quiet,
      [byId("focus--no-ring"), byId("button--low-contrast")],
      {
        url: server.url,
        ...(executablePath ? { executablePath } : {}),
      },
    );
    expect(result).toEqual([]);
  });
});

describe("static server", () => {
  it("serves files, index.html for folders, and refuses paths outside its root", async () => {
    const server = await serveStatic(storybookStatic);
    try {
      const index = await fetch(`${server.url}/index.json`);
      expect(index.headers.get("content-type")).toContain("application/json");
      expect((await fetch(`${server.url}/missing.js`)).status).toBe(404);
      expect((await fetch(`${server.url}/..%2F..%2Fhelpers.ts`)).status).toBe(403);
      expect((await fetch(`${server.url}/`)).status).toBe(404);
    } finally {
      await server.close();
    }
  });
});
