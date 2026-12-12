import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  compare,
  emptyBaseline,
  readBaseline,
  updateBaseline,
  writeBaseline,
  type Baseline,
} from "../src/baseline.js";
import { tempProject } from "./helpers.js";

const f = (storyId: string, rule: string, target = "button") => ({ storyId, rule, target });

const baseline: Baseline = {
  version: 1,
  stories: {
    "a--1": [
      { rule: "color-contrast", target: "button" },
      { rule: "color-contrast", target: "button" },
    ],
    "b--1": [{ rule: "button-name", target: "button" }],
    "c--1": [{ rule: "image-alt", target: "img" }],
  },
};

describe("compare", () => {
  it("fails only on findings the baseline does not list, counting duplicates", () => {
    const findings = [
      f("a--1", "color-contrast"),
      f("a--1", "color-contrast"),
      f("a--1", "color-contrast"),
      f("a--1", "label", "input"),
      f("new--1", "button-name"),
    ];
    const result = compare(findings, baseline, ["a--1", "b--1", "new--1"]);
    expect(result.added).toEqual([
      f("a--1", "color-contrast"),
      f("a--1", "label", "input"),
      f("new--1", "button-name"),
    ]);
    expect(result.known).toHaveLength(2);
    // b--1 was checked and its violation is gone; c--1 was not checked, so it is not "fixed".
    expect(result.fixed).toEqual([f("b--1", "button-name")]);
  });

  it("treats a finding in an unchecked story as new", () => {
    expect(compare([f("c--1", "image-alt", "img")], baseline, []).added).toHaveLength(1);
  });
});

describe("updateBaseline", () => {
  it("replaces checked stories, keeps the rest and drops deleted stories", () => {
    const next = updateBaseline(
      baseline,
      [f("b--1", "label", "input"), f("b--1", "button-name", "a"), f("z--1", "list", "ul")],
      ["a--1", "b--1", "z--1"],
      ["a--1", "b--1", "z--1"],
    );
    expect(next).toEqual({
      version: 1,
      stories: {
        "b--1": [
          { rule: "button-name", target: "a" },
          { rule: "label", target: "input" },
        ],
        "z--1": [{ rule: "list", target: "ul" }],
      },
    });
  });
});

describe("baseline files", () => {
  it("reads, writes and rejects files that are not baselines", () => {
    const dir = tempProject();
    const file = path.join(dir, "a11y-baseline.json");
    expect(readBaseline(file)).toEqual(emptyBaseline());
    writeBaseline(file, baseline);
    expect(readFileSync(file, "utf8").endsWith("}\n")).toBe(true);
    expect(readBaseline(file)).toEqual(baseline);
    writeFileSync(file, JSON.stringify({ version: 2 }));
    expect(() => readBaseline(file)).toThrow(/not an a11y baseline/);
  });
});
