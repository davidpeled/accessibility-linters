import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { compare, readBaseline, updateBaseline, writeBaseline } from "./baseline.js";
import { ConfigError, loadConfig, type ResolvedConfig } from "./config.js";
import { changesSince } from "./git.js";
import { checkStories as renderStories, type Violation } from "./render.js";
import {
  annotations,
  formatMissingStories,
  formatViolations,
  markdownSummary,
  storyAnnotations,
  summaryLine,
} from "./report.js";
import { serveStatic } from "./server.js";
import { checkStories as checkStoryGate } from "./story-gate.js";
import { listFiles } from "./glob.js";
import { parseIndex, storiesInScope } from "./stories.js";

const HELP = `storybook-a11y-gate: the rendered layer of an accessibility gate

Usage:
  storybook-a11y-gate stories [--base <ref>] [--all]
      Fail when a new component has no story (components added since the merge base with <ref>, or every
      component with --all).

  storybook-a11y-gate render [--base <ref>] [--update-baseline] [--storybook-dir <dir> | --url <url>]
      Render the stories of the components changed since <ref> (every story without --base) in Chromium, run
      axe-core and the keyboard checks, and fail on violations that are not in the baseline.

Options:
  --config <file>        Config file (default: a11y-gate.config.json in the current folder)
  --base <ref>           Git ref to diff against, such as origin/main
  --all                  Ignore --base and check everything
  --update-baseline      Record the violations found in the checked stories as known
  --storybook-dir <dir>  Built Storybook to serve (default: config storybookDir, storybook-static)
  --url <url>            Use a running Storybook instead (http://localhost:6006)
  --json <file>          Also write the findings as JSON
  --browser-path <path>  Chromium executable to use instead of Playwright's
  -h, --help             Show this help
`;

interface Io {
  cwd: string;
  env: NodeJS.ProcessEnv;
  log: (text: string) => void;
  error: (text: string) => void;
}

const defaultIo = (): Io => ({
  cwd: process.cwd(),
  env: process.env,
  log: (text) => console.log(text),
  error: (text) => console.error(text),
});

function github(io: Io, lines: string[], markdown?: string): void {
  if (io.env["GITHUB_ACTIONS"] !== "true") return;
  for (const line of lines) io.log(line);
  const summary = io.env["GITHUB_STEP_SUMMARY"];
  if (summary && markdown) appendFileSync(summary, `${markdown}\n`);
}

function stories(config: ResolvedConfig, values: Values, io: Io): number {
  let candidates: string[];
  if (values.all || !values.base) {
    if (!values.all) io.log("No --base given: checking every component.");
    candidates = listFiles(config.cwd, [config.storybookDir]);
  } else {
    candidates = changesSince(config.cwd, values.base).added;
  }
  const result = checkStoryGate(config, candidates);
  (result.missing.length ? io.error : io.log)(
    formatMissingStories(result.missing, result.checked.length),
  );
  github(io, storyAnnotations(result.missing));
  return result.missing.length ? 1 : 0;
}

async function render(config: ResolvedConfig, values: Values, io: Io): Promise<number> {
  const storybookDir = path.resolve(config.cwd, values["storybook-dir"] ?? config.storybookDir);
  let url = values.url?.replace(/\/$/, "");
  let close = async () => {};
  const served = !url;
  if (!url) {
    if (!existsSync(path.join(storybookDir, "index.json"))) {
      io.error(
        `No built Storybook at ${storybookDir} (index.json is missing). Run \`storybook build --test\` first, or pass --url.`,
      );
      return 2;
    }
    const server = await serveStatic(storybookDir);
    url = server.url;
    close = server.close;
  }
  try {
    const index = served
      ? readFileSync(path.join(storybookDir, "index.json"), "utf8")
      : await (await fetch(`${url}/index.json`)).text();
    const all = parseIndex(index);
    const changed =
      values.all || !values.base ? null : changesSince(config.cwd, values.base).changed;
    const scope = storiesInScope(config, all, changed);
    io.log(`Checking ${scope.stories.length} of ${all.length} stories (${scope.reason}).`);
    const violations = await renderStories(config, scope.stories, {
      url,
      ...(values["browser-path"] ? { executablePath: values["browser-path"] } : {}),
    });
    const baselineFile = path.resolve(config.cwd, config.baseline);
    const baseline = readBaseline(baselineFile);
    const checkedIds = scope.stories.map((story) => story.id);
    const result = compare<Violation>(violations, baseline, checkedIds);
    const updated = values["update-baseline"] === true;
    if (updated) {
      writeBaseline(
        baselineFile,
        updateBaseline(
          baseline,
          violations,
          checkedIds,
          all.map((story) => story.id),
        ),
      );
    }
    const summary = {
      checked: scope.stories.length,
      added: updated ? [] : result.added,
      known: updated ? violations : result.known,
      fixed: result.fixed,
      baselineFile: config.baseline,
      updated,
    };
    if (summary.added.length) io.error(formatViolations(summary.added));
    (summary.added.length ? io.error : io.log)(summaryLine(summary));
    github(io, annotations(summary.added), markdownSummary(summary));
    if (values.json) {
      writeFileSync(
        path.resolve(config.cwd, values.json),
        `${JSON.stringify({ checked: checkedIds, new: result.added, known: result.known, fixed: result.fixed }, null, 2)}\n`,
      );
    }
    return summary.added.length ? 1 : 0;
  } finally {
    await close();
  }
}

interface Values {
  config?: string;
  base?: string;
  all?: boolean;
  "update-baseline"?: boolean;
  "storybook-dir"?: string;
  url?: string;
  json?: string;
  "browser-path"?: string;
  help?: boolean;
}

/** Runs the CLI and returns its exit code: 0 passed, 1 failed the gate, 2 could not run. */
export async function main(argv: string[], io: Io = defaultIo()): Promise<number> {
  let parsed;
  try {
    parsed = parseArgs({
      args: argv,
      allowPositionals: true,
      options: {
        config: { type: "string" },
        base: { type: "string" },
        all: { type: "boolean" },
        "update-baseline": { type: "boolean" },
        "storybook-dir": { type: "string" },
        url: { type: "string" },
        json: { type: "string" },
        "browser-path": { type: "string" },
        help: { type: "boolean", short: "h" },
      },
    });
  } catch (error) {
    io.error(`${(error as Error).message}\n\n${HELP}`);
    return 2;
  }
  const values = parsed.values;
  const [command] = parsed.positionals;
  if (values.help || !command) {
    (command || values.help ? io.log : io.error)(HELP);
    return values.help ? 0 : 2;
  }
  try {
    const config = loadConfig(io.cwd, values.config);
    if (command === "stories") return stories(config, values, io);
    if (command === "render") return await render(config, values, io);
    io.error(`Unknown command "${command}".\n\n${HELP}`);
    return 2;
  } catch (error) {
    if (error instanceof ConfigError) {
      io.error(error.message);
      return 2;
    }
    io.error((error as Error).message);
    return 2;
  }
}
