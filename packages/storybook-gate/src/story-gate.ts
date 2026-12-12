import { readFileSync } from "node:fs";
import path from "node:path";
import { componentKey, importedKeys, isComponentFile, suggestedStoryFile } from "./components.js";
import type { ResolvedConfig } from "./config.js";
import { listFiles, matchesAny } from "./glob.js";

export interface MissingStory {
  /** The component file, relative to the config folder. */
  component: string;
  /** Where its story would go. */
  suggestion: string;
}

export interface StoryGateResult {
  /** Components checked: the new ones, or every one with `all`. */
  checked: string[];
  missing: MissingStory[];
}

/**
 * The gate rule: every new component has a story, so the rendered check can see it. A component has a story when a
 * story file shares its key (`Button.stories.tsx` for `Button.tsx`) or imports it with a relative path.
 */
export function checkStories(
  config: ResolvedConfig,
  candidates: readonly string[],
  read: (file: string) => string = (file) => readFileSync(path.join(config.cwd, file), "utf8"),
  files: readonly string[] = listFiles(config.cwd, [config.storybookDir]),
): StoryGateResult {
  const storyFiles = files.filter((file) => matchesAny(file, config.stories));
  const covered = new Set<string>();
  for (const story of storyFiles) {
    covered.add(componentKey(story));
    let source = "";
    try {
      source = read(story);
    } catch {
      // unreadable story: its key still counts
    }
    for (const key of importedKeys(story, source)) covered.add(key);
  }
  const checked = candidates.filter((file) => isComponentFile(config, file)).sort();
  const missing = checked
    .filter((file) => !covered.has(componentKey(file)))
    .map((component) => ({ component, suggestion: suggestedStoryFile(component) }));
  return { checked, missing };
}
