import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { changesSince, GitError } from "../src/git.js";
import { git, initRepo, tempProject } from "./helpers.js";

describe("changesSince", () => {
  it("lists added and changed files since the merge base, including uncommitted and untracked work", () => {
    const repo = tempProject({
      "ui/src/Button.tsx": "a",
      "ui/src/Card.tsx": "a",
      "other/x.ts": "",
    });
    initRepo(repo);
    git(repo, "checkout", "-q", "-b", "feature");
    writeFileSync(path.join(repo, "ui/src/Button.tsx"), "b");
    writeFileSync(path.join(repo, "ui/src/Badge.tsx"), "new");
    writeFileSync(path.join(repo, "other/y.ts"), "outside ui");
    git(repo, "add", "-A");
    git(repo, "commit", "-q", "-m", "change");
    writeFileSync(path.join(repo, "ui/src/Card.tsx"), "uncommitted");
    mkdirSync(path.join(repo, "ui/src/new"));
    writeFileSync(path.join(repo, "ui/src/new/Tag.tsx"), "untracked");

    expect(changesSince(path.join(repo, "ui"), "main")).toEqual({
      added: ["src/Badge.tsx", "src/new/Tag.tsx"],
      changed: ["src/Badge.tsx", "src/Button.tsx", "src/Card.tsx", "src/new/Tag.tsx"],
    });
  });

  it("falls back to the ref itself when there is no merge base, and reports git errors", () => {
    const repo = tempProject({ "a.ts": "" });
    initRepo(repo);
    const head = git(repo, "rev-parse", "HEAD").trim();
    expect(changesSince(repo, head)).toEqual({ added: [], changed: [] });
    expect(() => changesSince(repo, "no-such-ref")).toThrow(GitError);
  });
});
