import { existsSync, readFileSync, writeFileSync } from "node:fs";

/** One known violation: which check, and where in the story. */
export interface BaselineEntry {
  rule: string;
  target: string;
}

/** `a11y-baseline.json`: the violations that existed when the gate was adopted, per story id. */
export interface Baseline {
  version: 1;
  stories: Record<string, BaselineEntry[]>;
}

/** What a run found, in the shape the baseline compares. */
export interface Finding extends BaselineEntry {
  storyId: string;
}

export const emptyBaseline = (): Baseline => ({ version: 1, stories: {} });

export function readBaseline(file: string): Baseline {
  if (!existsSync(file)) return emptyBaseline();
  const parsed = JSON.parse(readFileSync(file, "utf8")) as Partial<Baseline>;
  if (parsed.version !== 1 || typeof parsed.stories !== "object" || parsed.stories === null) {
    throw new Error(
      `${file} is not an a11y baseline (expected { "version": 1, "stories": { ... } })`,
    );
  }
  return { version: 1, stories: parsed.stories };
}

const key = (entry: BaselineEntry) => `${entry.rule}\u0000${entry.target}`;

export interface Comparison<T extends Finding> {
  /** Not in the baseline: these fail the run. */
  added: T[];
  /** In the baseline: reported, never failing. */
  known: T[];
  /** In the baseline for a checked story but not found any more: the baseline can shrink. */
  fixed: Finding[];
}

/**
 * Splits the findings of the checked stories into new and known ones. Entries count: a baseline with two
 * `color-contrast` entries on the same target tolerates two, not three.
 */
export function compare<T extends Finding>(
  findings: readonly T[],
  baseline: Baseline,
  checkedStoryIds: readonly string[],
): Comparison<T> {
  const remaining = new Map<string, Map<string, number>>();
  for (const storyId of checkedStoryIds) {
    const counts = new Map<string, number>();
    for (const entry of baseline.stories[storyId] ?? []) {
      counts.set(key(entry), (counts.get(key(entry)) ?? 0) + 1);
    }
    remaining.set(storyId, counts);
  }
  const added: T[] = [];
  const known: T[] = [];
  for (const finding of findings) {
    const counts = remaining.get(finding.storyId);
    const left = counts?.get(key(finding)) ?? 0;
    if (left > 0) {
      counts!.set(key(finding), left - 1);
      known.push(finding);
    } else {
      added.push(finding);
    }
  }
  const fixed: Finding[] = [];
  for (const [storyId, counts] of remaining) {
    for (const entry of baseline.stories[storyId] ?? []) {
      const left = counts.get(key(entry)) ?? 0;
      if (left > 0) {
        counts.set(key(entry), left - 1);
        fixed.push({ storyId, ...entry });
      }
    }
  }
  return { added, known, fixed };
}

/**
 * The baseline after a run: the checked stories get exactly their findings, stories that no longer exist are
 * dropped, and every other story keeps its entries.
 */
export function updateBaseline(
  baseline: Baseline,
  findings: readonly Finding[],
  checkedStoryIds: readonly string[],
  allStoryIds: readonly string[],
): Baseline {
  const all = new Set(allStoryIds);
  const stories: Record<string, BaselineEntry[]> = {};
  for (const [storyId, entries] of Object.entries(baseline.stories)) {
    if (all.has(storyId)) stories[storyId] = entries;
  }
  for (const storyId of checkedStoryIds) delete stories[storyId];
  for (const { storyId, rule, target } of findings)
    (stories[storyId] ??= []).push({ rule, target });
  const sorted: Record<string, BaselineEntry[]> = {};
  for (const storyId of Object.keys(stories).sort()) {
    sorted[storyId] = stories[storyId]!.sort((a, b) => key(a).localeCompare(key(b)));
  }
  return { version: 1, stories: sorted };
}

export function writeBaseline(file: string, baseline: Baseline): void {
  writeFileSync(file, `${JSON.stringify(baseline, null, 2)}\n`);
}
