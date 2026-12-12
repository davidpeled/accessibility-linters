import path from "node:path";
import type { Framework, ResolvedConfig } from "./config.js";
import { matchesAny } from "./glob.js";

/** Suffixes that name a part of a component: `Button.module.css`, `button.component.html`, `Button.styles.ts`. */
const PART_SUFFIXES =
  /\.(stories|story|component|module|styles?|css|scss|sass|less|html|template)$/;

/**
 * What ties a component's files and its stories together: its folder and its name without extensions.
 * `src/Button.tsx`, `src/Button.module.css` and `src/Button.stories.tsx` all have the key `src/Button`;
 * `lib/button/button.component.ts`, `.html` and `button.component.stories.ts` have `lib/button/button`.
 */
export function componentKey(file: string): string {
  const posix = file.replace(/\\/g, "/").replace(/^\.\//, "");
  const dir = path.posix.dirname(posix);
  let name = path.posix.basename(posix);
  name = name.replace(/\.[cm]?[jt]sx?$|\.mdx$|\.(css|scss|sass|less|html)$/, "");
  while (PART_SUFFIXES.test(name)) name = name.replace(PART_SUFFIXES, "");
  return dir === "." ? name : `${dir}/${name}`;
}

/** Whether `file` is a component: it matches `components`, not `ignore`, and looks like one for the framework. */
export function isComponentFile(config: ResolvedConfig, file: string): boolean {
  if (!matchesAny(file, config.components) || matchesAny(file, config.ignore)) return false;
  return looksLikeComponent(config.framework, file);
}

/** React components are PascalCase files (`Button.tsx`); Angular ones are `*.component.ts`. */
export function looksLikeComponent(framework: Framework, file: string): boolean {
  const name = path.posix.basename(file);
  return framework === "angular" ? /\.component\.ts$/.test(name) : /^[A-Z]/.test(name);
}

const IMPORT =
  /(?:import|export)\s[^'"]*?from\s*["']([^"']+)["']|import\(\s*["']([^"']+)["']\s*\)/g;

/** Keys of the files a story imports with a relative path: what the story renders. */
export function importedKeys(storyFile: string, source: string): string[] {
  const dir = path.posix.dirname(storyFile.replace(/\\/g, "/").replace(/^\.\//, ""));
  const keys: string[] = [];
  for (const match of source.matchAll(IMPORT)) {
    const specifier = match[1] ?? match[2]!;
    if (!specifier.startsWith(".")) continue;
    keys.push(componentKey(path.posix.normalize(`${dir}/${specifier}`)));
  }
  return keys;
}

/** Where the story for a new component goes: next to it, `Badge.stories.tsx` or `badge.component.stories.ts`. */
export function suggestedStoryFile(file: string): string {
  const extension = path.posix.extname(file);
  const base = file.slice(0, -extension.length);
  return `${base}.stories${extension === ".jsx" ? ".jsx" : extension}`;
}
