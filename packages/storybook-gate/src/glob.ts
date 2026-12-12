import { readdirSync } from "node:fs";
import path from "node:path";

/**
 * A glob as a regular expression over `/`-separated relative paths: `**` matches any number of folders, `*` and
 * `?` stay inside one, and `{a,b}` is a choice.
 */
export function globToRegExp(glob: string): RegExp {
  let source = "";
  for (let i = 0; i < glob.length; i++) {
    const char = glob[i]!;
    if (char === "*") {
      if (glob[i + 1] === "*") {
        const slash = glob[i + 2] === "/";
        source += slash ? "(?:.*/)?" : ".*";
        i += slash ? 2 : 1;
      } else {
        source += "[^/]*";
      }
    } else if (char === "?") {
      source += "[^/]";
    } else if (char === "{") {
      const end = glob.indexOf("}", i);
      if (end === -1) {
        source += "\\{";
      } else {
        source += `(?:${glob
          .slice(i + 1, end)
          .split(",")
          .map((part) => part.replace(/[.+^$()|[\]\\]/g, "\\$&").replace(/\*/g, "[^/]*"))
          .join("|")})`;
        i = end;
      }
    } else {
      source += char.replace(/[.+^$()|[\]\\]/g, "\\$&");
    }
  }
  return new RegExp(`^${source}$`);
}

/** Whether `file` (relative, `/`-separated) matches any of `globs`. */
export function matchesAny(file: string, globs: readonly string[]): boolean {
  return globs.some((glob) => globToRegExp(glob).test(file));
}

const SKIPPED = new Set(["node_modules", ".git", ".nx", "dist", "coverage"]);

/** Every file under `root`, relative and `/`-separated, skipping dependency and build folders. */
export function listFiles(root: string, skip: readonly string[] = []): string[] {
  const files: string[] = [];
  const skipped = new Set([...SKIPPED, ...skip]);
  const walk = (dir: string) => {
    for (const entry of readdirSync(path.join(root, dir), { withFileTypes: true })) {
      const relative = dir ? `${dir}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        if (!skipped.has(entry.name) && !skipped.has(relative)) walk(relative);
      } else if (entry.isFile()) {
        files.push(relative);
      }
    }
  };
  walk("");
  return files.sort();
}
