import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const fixtures = fileURLToPath(new URL("./fixtures/", import.meta.url));
export const storybookStatic = path.join(fixtures, "storybook-static");
export const examples = fileURLToPath(new URL("../../../examples/", import.meta.url));

/** A temporary folder with `files` written into it. */
export function tempProject(files: Record<string, string> = {}): string {
  const dir = mkdtempSync(path.join(tmpdir(), "a11y-gate-"));
  for (const [file, content] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
    writeFileSync(path.join(dir, file), content);
  }
  return dir;
}

export const git = (cwd: string, ...args: string[]): string =>
  execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });

/** `git init` with one commit of everything in `cwd`, on branch `main`. */
export function initRepo(cwd: string): void {
  git(cwd, "init", "-q", "-b", "main");
  git(cwd, "config", "user.email", "test@example.com");
  git(cwd, "config", "user.name", "Test");
  git(cwd, "config", "commit.gpgsign", "false");
  git(cwd, "add", "-A");
  git(cwd, "commit", "-q", "-m", "init");
}

/** Chromium for the render tests: PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH, or Playwright's own. */
export const executablePath = process.env["PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH"];
