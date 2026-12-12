import type { Finding } from "./baseline.js";
import { guidance, type Violation } from "./render.js";
import type { MissingStory } from "./story-gate.js";

/** Escapes a value for a GitHub Actions workflow command. */
const escapeData = (value: string): string =>
  value.replace(/%/g, "%25").replace(/\r/g, "%0D").replace(/\n/g, "%0A");
const escapeProperty = (value: string): string =>
  escapeData(value).replace(/:/g, "%3A").replace(/,/g, "%2C");

/** `::error file=...,title=...::message` lines, which GitHub shows on the pull request's files. */
export function annotations(violations: readonly Violation[]): string[] {
  return violations.map(
    (v) =>
      `::error file=${escapeProperty(v.file)},title=${escapeProperty(`a11y ${v.rule} (${v.storyId})`)}::${escapeData(
        `${v.message}\nAt ${v.target}\n${guidance(v)}`,
      )}`,
  );
}

export function storyAnnotations(missing: readonly MissingStory[]): string[] {
  return missing.map(
    (m) =>
      `::error file=${escapeProperty(m.component)},title=a11y story required::${escapeData(
        `New component without a story. Add ${m.suggestion} so the rendered accessibility check can see it.`,
      )}`,
  );
}

/** The console report: new violations grouped by story, each with its WCAG criterion and fix. */
export function formatViolations(violations: readonly Violation[]): string {
  const byStory = new Map<string, Violation[]>();
  for (const violation of violations) {
    const list = byStory.get(violation.storyId) ?? [];
    list.push(violation);
    byStory.set(violation.storyId, list);
  }
  const lines: string[] = [];
  for (const [storyId, list] of byStory) {
    lines.push(`✗ ${list[0]!.story} (${storyId})  ${list[0]!.file}`);
    for (const v of list) {
      lines.push(`  ${v.rule}${v.impact ? ` [${v.impact}]` : ""}: ${v.message}`);
      lines.push(`    at ${v.target}`);
      lines.push(`    ${guidance(v)}`);
      if (v.helpUrl) lines.push(`    ${v.helpUrl}`);
    }
    lines.push("");
  }
  return lines.join("\n");
}

export interface RenderSummary {
  checked: number;
  added: readonly Violation[];
  known: readonly Violation[];
  fixed: readonly Finding[];
  baselineFile: string;
  updated: boolean;
}

export function summaryLine(summary: RenderSummary): string {
  const stories = new Set(summary.added.map((v) => v.storyId)).size;
  const parts = [
    summary.added.length === 0
      ? `✓ No new accessibility violations in ${summary.checked} stories`
      : `✗ ${summary.added.length} new accessibility violation(s) in ${stories} of ${summary.checked} stories`,
  ];
  if (summary.known.length > 0)
    parts.push(`${summary.known.length} known in ${summary.baselineFile}`);
  if (summary.fixed.length > 0 && !summary.updated) {
    parts.push(
      `${summary.fixed.length} baseline entr${summary.fixed.length === 1 ? "y is" : "ies are"} fixed: run with --update-baseline to remove them`,
    );
  }
  if (summary.updated) parts.push(`${summary.baselineFile} updated`);
  return parts.join("; ") + ".";
}

/** Markdown for the job summary ($GITHUB_STEP_SUMMARY). */
export function markdownSummary(summary: RenderSummary): string {
  const lines = [`### Accessibility: ${summaryLine(summary)}`, ""];
  if (summary.added.length > 0) {
    lines.push("| Story | Check | Element | WCAG and fix |", "| --- | --- | --- | --- |");
    for (const v of summary.added) {
      const cell = (text: string) => text.replace(/\|/g, "\\|").replace(/\n/g, " ");
      lines.push(
        `| ${cell(v.story)} | \`${v.rule}\` | \`${cell(v.target)}\` | ${cell(`${v.message} ${guidance(v)}`)} |`,
      );
    }
    lines.push("");
  }
  return lines.join("\n");
}

export function formatMissingStories(missing: readonly MissingStory[], checked: number): string {
  if (missing.length === 0) return `✓ Every new component has a story (${checked} checked).`;
  return [
    `✗ ${missing.length} new component(s) without a story. The rendered accessibility check only sees components that have one:`,
    ...missing.map((m) => `  ${m.component}: add ${m.suggestion}`),
  ].join("\n");
}
