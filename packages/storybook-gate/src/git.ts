import { execFileSync } from "node:child_process";

export class GitError extends Error {}

const git = (cwd: string, args: string[]): string => {
  try {
    return execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  } catch (error) {
    const stderr = (error as { stderr?: string }).stderr?.trim();
    throw new GitError(`git ${args.join(" ")} failed${stderr ? `: ${stderr}` : ""}`);
  }
};

const lines = (output: string): string[] =>
  output
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

export interface Changes {
  /** Files added since the merge base, including untracked ones, relative to `cwd`. */
  added: string[];
  /** Files added, changed or renamed since the merge base, including uncommitted and untracked ones. */
  changed: string[];
}

/**
 * What changed between the merge base of `base` and the working tree, limited to `cwd` and relative to it. In CI
 * that is the pull request; locally it also covers work not committed yet.
 */
export function changesSince(cwd: string, base: string): Changes {
  let mergeBase: string;
  try {
    mergeBase = git(cwd, ["merge-base", base, "HEAD"]).trim();
  } catch {
    mergeBase = git(cwd, ["rev-parse", "--verify", `${base}^{commit}`]).trim();
  }
  const diff = (filter: string) =>
    lines(
      git(cwd, [
        "diff",
        "--name-only",
        "--no-renames",
        `--diff-filter=${filter}`,
        "--relative",
        mergeBase,
      ]),
    );
  const untracked = lines(git(cwd, ["ls-files", "--others", "--exclude-standard"]));
  const added = [...new Set([...diff("A"), ...untracked])].sort();
  const changed = [...new Set([...diff("ACMR"), ...untracked])].sort();
  return { added, changed };
}
