import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { main } from "../src/cli.js";
import { executablePath, git, initRepo, storybookStatic, tempProject } from "./helpers.js";

function io(cwd: string, env: NodeJS.ProcessEnv = {}) {
  const out: string[] = [];
  const err: string[] = [];
  return {
    io: { cwd, env, log: (t: string) => out.push(t), error: (t: string) => err.push(t) },
    out,
    err,
  };
}

const browser = executablePath ? ["--browser-path", executablePath] : [];

/** A React project whose stories are the fixture Storybook's. */
function project(): string {
  return tempProject({
    "a11y-gate.config.json": JSON.stringify({
      framework: "react",
      storybookDir: storybookStatic,
      timeout: 1000,
      skipTags: ["skip-a11y", "slow"],
    }),
    "src/components/Button.tsx": "export const Button = () => null;",
    "src/components/Button.stories.tsx": 'import { Button } from "./Button";',
    "src/components/IconButton.tsx": "export const IconButton = () => null;",
    "src/components/IconButton.stories.tsx": 'import { IconButton } from "./IconButton";',
  });
}

describe("cli", () => {
  it("prints help and rejects unknown commands and options", async () => {
    const help = io("/");
    expect(await main(["--help"], help.io)).toBe(0);
    expect(help.out[0]).toContain("Usage:");
    expect(await main([], io("/").io)).toBe(2);
    expect(await main(["deploy"], io(tempProject()).io)).toBe(2);
    const bad = io("/");
    expect(await main(["render", "--nope"], bad.io)).toBe(2);
    expect(bad.err[0]).toContain("Unknown option");
  });

  it("reports config and git errors with exit code 2", async () => {
    const broken = io(tempProject({ "a11y-gate.config.json": "{" }));
    expect(await main(["stories"], broken.io)).toBe(2);
    expect(broken.err[0]).toContain("is not valid JSON");
    const notGit = io(tempProject());
    expect(await main(["stories", "--base", "main"], notGit.io)).toBe(2);
    expect(notGit.err[0]).toContain("git");
  });

  it("stories: fails on a new component without a story, with an annotation in GitHub Actions", async () => {
    const cwd = project();
    initRepo(cwd);
    writeFileSync(path.join(cwd, "src/components/Badge.tsx"), "export const Badge = () => null;");
    const run = io(cwd, { GITHUB_ACTIONS: "true" });
    expect(await main(["stories", "--base", "main"], run.io)).toBe(1);
    expect(run.err.join("\n")).toContain(
      "src/components/Badge.tsx: add src/components/Badge.stories.tsx",
    );
    expect(run.out.join("\n")).toContain(
      "::error file=src/components/Badge.tsx,title=a11y story required::",
    );

    writeFileSync(
      path.join(cwd, "src/components/Badge.stories.tsx"),
      'import { Badge } from "./Badge";',
    );
    const fixed = io(cwd);
    expect(await main(["stories", "--base", "main"], fixed.io)).toBe(0);
    expect(fixed.out.join("\n")).toContain("Every new component has a story (1 checked)");
  });

  it("stories: checks every component without --base", async () => {
    const run = io(project());
    expect(await main(["stories"], run.io)).toBe(0);
    expect(run.out.join("\n")).toContain("checking every component");
    expect(await main(["stories", "--all"], io(project()).io)).toBe(0);
  });

  it("render: needs a built Storybook", async () => {
    const run = io(tempProject());
    expect(await main(["render"], run.io)).toBe(2);
    expect(run.err[0]).toContain("Run `storybook build --test` first");
  });

  it("render: fails on new violations, records a baseline, then passes and reports fixed entries", async () => {
    const cwd = project();
    initRepo(cwd);
    git(cwd, "checkout", "-q", "-b", "feature");
    // Only the IconButton changed: its two stories are checked, Button's are not.
    writeFileSync(
      path.join(cwd, "src/components/IconButton.tsx"),
      "export const IconButton = () => 1;",
    );
    const summary = path.join(cwd, "summary.md");

    const first = io(cwd, { GITHUB_ACTIONS: "true", GITHUB_STEP_SUMMARY: summary });
    expect(
      await main(["render", "--base", "main", "--json", "out.json", ...browser], first.io),
    ).toBe(1);
    expect(first.out[0]).toBe("Checking 2 of 15 stories (1 changed file(s)).");
    const errors = first.err.join("\n");
    expect(errors).toContain("✗ IconButton / Unlabeled (icon-button--unlabeled)");
    expect(errors).toContain(
      "WCAG 4.1.2 Name, Role, Value, Level A. Fix: use <IconButton> with aria-label",
    );
    expect(errors).toContain("✗ 1 new accessibility violation(s) in 1 of 2 stories.");
    expect(first.out.join("\n")).toContain("::error file=src/components/IconButton.stories.tsx");
    expect(readFileSync(summary, "utf8")).toContain("| IconButton / Unlabeled | `button-name` |");
    const json = JSON.parse(readFileSync(path.join(cwd, "out.json"), "utf8")) as {
      new: unknown[];
      checked: string[];
    };
    expect(json.new).toHaveLength(1);
    expect(json.checked).toEqual(["icon-button--labeled", "icon-button--unlabeled"]);

    const update = io(cwd);
    expect(
      await main(["render", "--base", "main", "--update-baseline", ...browser], update.io),
    ).toBe(0);
    expect(update.out.join("\n")).toContain(
      "1 known in a11y-baseline.json; a11y-baseline.json updated.",
    );
    const baseline = JSON.parse(
      readFileSync(path.join(cwd, "a11y-baseline.json"), "utf8"),
    ) as unknown;
    expect(baseline).toEqual({
      version: 1,
      stories: { "icon-button--unlabeled": [{ rule: "button-name", target: "button" }] },
    });

    const again = io(cwd);
    expect(await main(["render", "--base", "main", ...browser], again.io)).toBe(0);
    expect(again.out.join("\n")).toContain(
      "✓ No new accessibility violations in 2 stories; 1 known",
    );

    // A baseline entry that no longer happens is reported as fixed.
    writeFileSync(
      path.join(cwd, "a11y-baseline.json"),
      JSON.stringify({
        version: 1,
        stories: {
          "icon-button--unlabeled": [{ rule: "button-name", target: "button" }],
          "icon-button--labeled": [{ rule: "color-contrast", target: "button" }],
        },
      }),
    );
    const shrink = io(cwd);
    expect(await main(["render", "--base", "main", ...browser], shrink.io)).toBe(0);
    expect(shrink.out.join("\n")).toContain("1 baseline entry is fixed");
  });

  it("render: checks every story with --all against a running Storybook URL", async () => {
    const { serveStatic } = await import("../src/server.js");
    const server = await serveStatic(storybookStatic);
    try {
      const cwd = tempProject({
        "a11y-gate.config.json": JSON.stringify({ timeout: 1000, focus: false }),
      });
      const run = io(cwd);
      expect(await main(["render", "--all", "--url", `${server.url}/`, ...browser], run.io)).toBe(
        1,
      );
      expect(run.out[0]).toBe("Checking 14 of 15 stories (every story).");
      expect(run.err.join("\n")).toContain("color-contrast");
      expect(run.err.join("\n")).not.toContain("focus-visible");
    } finally {
      await server.close();
    }
  });
});
