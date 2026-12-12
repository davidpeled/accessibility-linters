import { readFileSync } from "node:fs";
import path from "node:path";
import { componentKey, importedKeys } from "./components.js";
import type { ResolvedConfig } from "./config.js";
import { matchesAny } from "./glob.js";

/** A story from Storybook's `index.json` (Storybook 7 and later). */
export interface Story {
  id: string;
  title: string;
  name: string;
  /** The story file, relative to the config folder (Storybook writes `./src/Button.stories.tsx`). */
  importPath: string;
  tags: string[];
}

interface IndexJson {
  v?: number;
  entries?: Record<string, Partial<Story> & { type?: string }>;
  stories?: Record<string, Partial<Story> & { type?: string }>;
}

/** The stories (not docs pages) in a Storybook `index.json`, sorted by id. */
export function parseIndex(json: string): Story[] {
  const index = JSON.parse(json) as IndexJson;
  const entries = index.entries ?? index.stories ?? {};
  return Object.values(entries)
    .filter((entry) => (entry.type ?? "story") === "story" && typeof entry.id === "string")
    .map((entry) => ({
      id: entry.id!,
      title: entry.title ?? entry.id!,
      name: entry.name ?? entry.id!,
      importPath: (entry.importPath ?? "").replace(/^\.\//, ""),
      tags: entry.tags ?? [],
    }))
    .sort((a, b) => a.id.localeCompare(b.id));
}

export interface Scope {
  /** Stories to render. */
  stories: Story[];
  /** Why: every story, or the changed files that selected them. */
  reason: string;
}

/**
 * The stories of the components a change reaches. A story is in scope when its file changed, or a changed file
 * has the key of the story file or of a file the story imports (`Button.tsx`, `Button.module.css` and
 * `button.component.html` all reach `Button.stories.tsx`). A change to an `alwaysRunOn` file, or no list of
 * changes, selects every story.
 */
export function storiesInScope(
  config: ResolvedConfig,
  stories: readonly Story[],
  changed: readonly string[] | null,
  read: (file: string) => string = (file) => readFileSync(path.join(config.cwd, file), "utf8"),
): Scope {
  const checkable = stories.filter(
    (story) => !story.tags.some((tag) => config.skipTags.includes(tag)),
  );
  if (changed === null) return { stories: checkable, reason: "every story" };
  const global = changed.filter((file) => matchesAny(file, config.alwaysRunOn));
  if (global.length > 0) {
    return { stories: checkable, reason: `every story (${global.slice(0, 3).join(", ")} changed)` };
  }
  const changedFiles = new Set(changed);
  const changedKeys = new Set(changed.map(componentKey));
  const keysByFile = new Map<string, string[]>();
  const keysOf = (file: string): string[] => {
    let keys = keysByFile.get(file);
    if (!keys) {
      let source = "";
      try {
        source = read(file);
      } catch {
        // a story file that is not on disk only matches by its own key
      }
      keys = [componentKey(file), ...importedKeys(file, source)];
      keysByFile.set(file, keys);
    }
    return keys;
  };
  const selected = checkable.filter(
    (story) =>
      changedFiles.has(story.importPath) ||
      keysOf(story.importPath).some((key) => changedKeys.has(key)),
  );
  return { stories: selected, reason: `${changed.length} changed file(s)` };
}
