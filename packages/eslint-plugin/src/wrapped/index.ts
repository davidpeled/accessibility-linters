import type { TSESLint } from "@typescript-eslint/utils";
import { createRequire } from "node:module";
import type { Framework } from "../utils/create-rule.js";
import { ANGULAR_TEMPLATE_GUIDANCE, JSX_A11Y_GUIDANCE, type WrappedGuidance } from "./guidance.js";
import { wrapRule, type A11yRule, type UpstreamRule } from "./wrap-rule.js";

const require = createRequire(import.meta.url);

interface UpstreamPlugin {
  rules: Record<string, UpstreamRule>;
  flatConfigs?: { recommended?: { rules?: Record<string, unknown> } };
  configs?: { recommended?: { rules?: Record<string, unknown> } };
}

/** An upstream plugin this package wraps, and where its rules land. */
export interface Upstream {
  /** npm package name. */
  packageName: string;
  /** Prefix of the wrapped rules: `jsx-a11y/alt-text`, `template/alt-text`. */
  prefix: string;
  framework: Framework;
  guidance: Record<string, WrappedGuidance>;
  /** See `wrapRule`'s `runsOn`. */
  runsOn?: (sourceCode: Readonly<TSESLint.SourceCode>) => boolean;
}

export const UPSTREAMS: Upstream[] = [
  {
    packageName: "eslint-plugin-jsx-a11y",
    prefix: "jsx-a11y",
    framework: "react",
    guidance: JSX_A11Y_GUIDANCE,
  },
  {
    packageName: "@angular-eslint/eslint-plugin-template",
    prefix: "template",
    framework: "angular",
    guidance: ANGULAR_TEMPLATE_GUIDANCE,
    // Template files only: the parser services of @angular-eslint/template-parser.
    runsOn: (sourceCode) =>
      typeof (sourceCode.parserServices as Record<string, unknown> | undefined)?.[
        "convertNodeSourceSpanToLoc"
      ] === "function",
  },
];

export interface LoadedUpstream extends Upstream {
  /** The wrapped rules, keyed by this plugin's rule name (`jsx-a11y/alt-text`). */
  rules: Record<string, A11yRule>;
  /** Preset entries: severity and options as the upstream recommended config sets them. */
  preset: Record<string, unknown>;
}

/** The installed plugin, or `null` when the optional peer dependency is missing. */
function load(packageName: string): UpstreamPlugin | null {
  try {
    const loaded = require(packageName) as UpstreamPlugin & { default?: UpstreamPlugin };
    return loaded.rules ? loaded : (loaded.default ?? null);
  } catch {
    return null;
  }
}

/** Upstream severity and options for `rule`, or `"error"` when the upstream has no preset entry. */
function presetEntry(plugin: UpstreamPlugin, prefix: string, rule: string): unknown {
  const recommended = plugin.flatConfigs?.recommended?.rules ?? plugin.configs?.recommended?.rules;
  if (!recommended) return "error";
  return recommended[`${prefix}/${rule}`] ?? "off";
}

const isOff = (entry: unknown): boolean => {
  const level = Array.isArray(entry) ? (entry[0] as unknown) : entry;
  return level === "off" || level === 0;
};

/** Error severity, keeping the upstream options. */
const asError = (entry: unknown): unknown =>
  Array.isArray(entry) ? ["error", ...(entry.slice(1) as unknown[])] : "error";

/** Loads one upstream and wraps every rule that has guidance and exists in the installed version. */
export function loadUpstream(
  upstream: Upstream,
  plugin: UpstreamPlugin | null = load(upstream.packageName),
): LoadedUpstream | null {
  if (!plugin) return null;
  const rules: Record<string, A11yRule> = {};
  const preset: Record<string, unknown> = {};
  for (const [rule, guidance] of Object.entries(upstream.guidance)) {
    const original = plugin.rules[rule];
    if (!original) continue;
    const name = `${upstream.prefix}/${rule}`;
    const entry = presetEntry(plugin, upstream.prefix, rule);
    const recommended = !isOff(entry);
    rules[name] = wrapRule(original, {
      name,
      framework: upstream.framework,
      recommended,
      guidance,
      ...(upstream.runsOn ? { runsOn: upstream.runsOn } : {}),
    });
    if (recommended) preset[name] = asError(entry);
  }
  return { ...upstream, rules, preset };
}

/** Every upstream that is installed, by framework. */
export const loaded: Partial<Record<Framework, LoadedUpstream>> = Object.fromEntries(
  UPSTREAMS.map((upstream) => [upstream.framework, loadUpstream(upstream)] as const).filter(
    (pair): pair is [Framework, LoadedUpstream] => pair[1] !== null,
  ),
);

/**
 * Preset entries (`a11y-gate/jsx-a11y/alt-text: "error"`) of the wrapped rules for `framework`. Throws with the
 * install command when the upstream plugin is not installed, so a preset never silently checks less.
 */
export function wrappedPresetRules(
  framework: Framework,
  prefix: string,
  from: Partial<Record<Framework, LoadedUpstream>> = loaded,
): Record<string, TSESLint.Linter.RuleEntry> {
  const upstream = from[framework];
  if (!upstream) {
    const missing = UPSTREAMS.find((candidate) => candidate.framework === framework)!;
    throw new Error(
      `eslint-plugin-a11y-gate: the "${framework}" preset wraps ${missing.packageName}, which is not installed. ` +
        `Run: npm install --save-dev ${missing.packageName}`,
    );
  }
  return Object.fromEntries(
    Object.entries(upstream.preset).map(([rule, entry]) => [
      `${prefix}/${rule}`,
      entry as TSESLint.Linter.RuleEntry,
    ]),
  );
}
