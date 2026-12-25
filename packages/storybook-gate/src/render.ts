import type { Browser, Page } from "playwright";
import type { ResolvedConfig } from "./config.js";
import { defaultFixes } from "./fixes.js";
import { FOCUS_SETUP, markFocusable, NO_MOTION_CSS, readFocus, type FocusSetup } from "./focus.js";
import type { Story } from "./stories.js";
import { criteriaFromAxeTags, describeCriteria } from "./wcag.js";

/** One problem in one story, with everything a fix message needs. */
export interface Violation {
  storyId: string;
  story: string;
  /** The story file, relative to the config folder. */
  file: string;
  /** axe-core rule id, or `focus-visible`, `keyboard-trap`, `story-error`. */
  rule: string;
  /** `axe`, `keyboard` or `storybook`. */
  source: "axe" | "keyboard" | "storybook";
  impact: string | null;
  /** CSS selector of the element. */
  target: string;
  html: string;
  /** What is wrong. */
  message: string;
  /** WCAG 2.2 success criteria. */
  criteria: string[];
  /** The approved component or prop. */
  fix: string;
  helpUrl: string | null;
}

const CRITERIA: Record<string, string[]> = {
  "focus-visible": ["2.4.7"],
  "keyboard-trap": ["2.1.2"],
  "story-error": [],
};

/** Builds the fix text: the configured one, the default for the rule, or the axe help page. */
export function fixFor(config: ResolvedConfig, rule: string, helpUrl: string | null): string {
  const fixes = { ...defaultFixes(config.designSystem, config.focusRing), ...config.fixes };
  return fixes[rule] ?? (helpUrl ? `see ${helpUrl}` : "see the rule's documentation");
}

/** `WCAG 1.4.3 Contrast (Minimum), Level AA. Fix: use ...` */
export function guidance(violation: Pick<Violation, "criteria" | "fix">): string {
  const wcag = describeCriteria(violation.criteria);
  return [wcag && `${wcag}.`, `Fix: ${violation.fix.replace(/\.$/, "")}.`]
    .filter(Boolean)
    .join(" ");
}

interface AxeNode {
  target: unknown[];
  html: string;
  failureSummary?: string;
}

interface AxeResult {
  id: string;
  impact?: string | null;
  tags: string[];
  help: string;
  helpUrl: string;
  nodes: AxeNode[];
}

const selector = (target: unknown[]): string =>
  target.map((part) => (Array.isArray(part) ? part.join(" >>> ") : String(part))).join(" ");

/** The line of axe's failure summary that says what is wrong (`Element has insufficient color contrast ...`). */
const summaryLine = (summary: string | undefined): string =>
  summary
    ?.split("\n")
    .map((line) => line.trim())
    .find((line) => line && !/^Fix (any|all) of the following:?$/.test(line)) ?? "";

export function axeViolations(
  config: ResolvedConfig,
  story: Story,
  results: readonly AxeResult[],
): Violation[] {
  return results.flatMap((result) =>
    result.nodes.map((node) => {
      const detail = summaryLine(node.failureSummary);
      return {
        storyId: story.id,
        story: `${story.title} / ${story.name}`,
        file: story.importPath,
        rule: result.id,
        source: "axe" as const,
        impact: result.impact ?? null,
        target: selector(node.target),
        html: node.html,
        message: detail ? `${result.help}: ${detail}` : result.help,
        criteria: criteriaFromAxeTags(result.tags),
        fix: fixFor(config, result.id, result.helpUrl),
        helpUrl: result.helpUrl,
      };
    }),
  );
}

function ownViolation(
  config: ResolvedConfig,
  story: Story,
  rule: "focus-visible" | "keyboard-trap" | "story-error",
  target: string,
  html: string,
  message: string,
): Violation {
  return {
    storyId: story.id,
    story: `${story.title} / ${story.name}`,
    file: story.importPath,
    rule,
    source: rule === "story-error" ? "storybook" : "keyboard",
    impact: rule === "story-error" ? null : "serious",
    target,
    html,
    message,
    criteria: CRITERIA[rule]!,
    fix: fixFor(config, rule, null),
    helpUrl: null,
  };
}

/** Storybook's preview object, which knows how far the current story is. */
interface PreviewWindow {
  __STORYBOOK_PREVIEW__?: { currentRender?: { phase?: string } };
}

/** In the page: whether the story finished rendering and playing, or failed. */
function isSettled(root: string): boolean {
  const body = document.body;
  if (
    body.classList.contains("sb-show-errordisplay") ||
    body.classList.contains("sb-show-nopreview")
  ) {
    return true;
  }
  const preview = (window as unknown as PreviewWindow).__STORYBOOK_PREVIEW__;
  const rendered = (document.querySelector(root)?.childElementCount ?? 0) > 0;
  // Without Storybook's preview object there is no phase to read: content is all there is to go by.
  if (!preview) return rendered;
  const phase = preview.currentRender?.phase;
  // The last phase is `completed` up to Storybook 8.0 and `finished` in later versions, which only pass through
  // `completed` on their way to `afterEach`.
  return rendered && (phase === "completed" || phase === "finished");
}

/**
 * Opens the story and waits until it rendered and its `play` function finished, it failed, or it timed out.
 * Returns an error message, or null.
 */
async function openStory(
  page: Page,
  url: string,
  config: ResolvedConfig,
  story: Story,
): Promise<string | null> {
  await page.goto(`${url}/iframe.html?id=${encodeURIComponent(story.id)}&viewMode=story`);
  try {
    await page.waitForFunction(isSettled, config.root, { timeout: config.timeout });
  } catch {
    const playing = await page.evaluate(
      () =>
        (window as unknown as PreviewWindow).__STORYBOOK_PREVIEW__?.currentRender?.phase ===
        "playing",
    );
    return playing
      ? `The story's play function did not finish within ${config.timeout} ms.`
      : `The story did not render into ${config.root} within ${config.timeout} ms.`;
  }
  const error = await page.evaluate(() =>
    document.body.classList.contains("sb-show-errordisplay")
      ? (
          document.querySelector("#error-message")?.textContent ?? "The story threw an error."
        ).trim()
      : document.body.classList.contains("sb-show-nopreview")
        ? "Storybook found no story with this id."
        : null,
  );
  return error;
}

async function keyboardViolations(
  page: Page,
  config: ResolvedConfig,
  story: Story,
): Promise<Violation[]> {
  await page.addStyleTag({ content: NO_MOTION_CSS });
  const setup: FocusSetup = { ...FOCUS_SETUP, rootSelector: config.root };
  const count = await page.evaluate(markFocusable, setup);
  if (count === 0) return [];
  const violations: Violation[] = [];
  const seen = new Set<number>();
  let previous: number | null = null;
  for (let press = 0; press < config.maxTabs; press++) {
    await page.keyboard.press("Tab");
    const state = await page.evaluate(readFocus, setup);
    if (state.index === null) {
      if (seen.size > 0) break;
      continue;
    }
    if (
      state.index === previous ||
      (seen.has(state.index) && seen.size < count && !state.inModal)
    ) {
      violations.push(
        ownViolation(
          config,
          story,
          "keyboard-trap",
          state.target,
          state.html,
          "Keyboard focus cannot leave this element with Tab.",
        ),
      );
      break;
    }
    if (seen.has(state.index)) break;
    seen.add(state.index);
    if (!state.changed) {
      violations.push(
        ownViolation(
          config,
          story,
          "focus-visible",
          state.target,
          state.html,
          "Keyboard focus is not visible: the element looks the same focused and unfocused.",
        ),
      );
    }
    previous = state.index;
  }
  return violations;
}

/** Renders one story and runs axe-core and, unless turned off, the keyboard checks. */
export async function checkStory(
  page: Page,
  url: string,
  config: ResolvedConfig,
  story: Story,
): Promise<Violation[]> {
  const error = await openStory(page, url, config, story);
  if (error) return [ownViolation(config, story, "story-error", config.root, "", error)];
  const { AxeBuilder } = await import("@axe-core/playwright");
  let builder = new AxeBuilder({ page }).include(config.root).withTags(config.axe.tags);
  for (const exclude of config.axe.exclude) builder = builder.exclude(exclude);
  if (Object.keys(config.axe.rules).length > 0)
    builder = builder.options({ rules: config.axe.rules });
  const results = await builder.analyze();
  const violations = axeViolations(config, story, results.violations);
  if (config.focus) violations.push(...(await keyboardViolations(page, config, story)));
  return violations;
}

export interface RenderOptions {
  /** Base URL of a built or running Storybook. */
  url: string;
  /** A Chromium to use instead of Playwright's own (`PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` also works). */
  executablePath?: string;
  /** Called after each story. */
  onStory?: (story: Story, violations: Violation[], done: number, total: number) => void;
}

/** Launches Chromium and checks `stories`, `config.concurrency` at a time. */
export async function checkStories(
  config: ResolvedConfig,
  stories: readonly Story[],
  options: RenderOptions,
): Promise<Violation[]> {
  if (stories.length === 0) return [];
  let playwright: typeof import("playwright");
  try {
    playwright = await import("playwright");
  } catch {
    throw new Error(
      "storybook-a11y-gate needs Playwright: npm install --save-dev playwright && npx playwright install chromium",
    );
  }
  const executablePath =
    options.executablePath ?? process.env["PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH"];
  const browser: Browser = await playwright.chromium.launch(
    executablePath ? { executablePath } : {},
  );
  const results: Violation[][] = new Array<Violation[]>(stories.length);
  let next = 0;
  let done = 0;
  try {
    const worker = async () => {
      const context = await browser.newContext({ reducedMotion: "reduce" });
      const page = await context.newPage();
      try {
        while (next < stories.length) {
          const index = next++;
          const story = stories[index]!;
          results[index] = await checkStory(page, options.url, config, story);
          options.onStory?.(story, results[index], ++done, stories.length);
        }
      } finally {
        await context.close();
      }
    };
    await Promise.all(Array.from({ length: Math.min(config.concurrency, stories.length) }, worker));
  } finally {
    await browser.close();
  }
  return results.flat();
}
