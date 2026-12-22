import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

export type Framework = "react" | "angular";

/** The design system's components, by job. The same keys as `settings.a11yGate.components` in ESLint. */
export interface DesignSystemComponents {
  button: string;
  link: string;
  iconButton: string;
  image: string;
  textField: string;
  select: string;
  checkbox: string;
  heading: string;
  dialog: string;
}

/** `a11y-gate.config.json`. Every field is optional. */
export interface GateConfig {
  /** `react` or `angular`; picks the defaults below. Default: `angular` when `angular.json` exists. */
  framework?: Framework;
  /** Component source files (globs, relative to the config file). */
  components?: string[];
  /** Files that match `components` but are not components. */
  ignore?: string[];
  /** Story files. */
  stories?: string[];
  /** The built Storybook (`storybook build --test`). */
  storybookDir?: string;
  /** The violation baseline, committed with the code. */
  baseline?: string;
  /** Files whose change re-checks every story (Storybook config, global styles, tokens). */
  alwaysRunOn?: string[];
  /** Component names for fix messages. */
  designSystem?: Partial<DesignSystemComponents>;
  /** How the design system shows focus, named in focus messages. */
  focusRing?: string;
  /** Fix text per check (axe rule id or `focus-visible`, `keyboard-trap`, `story-error`), replacing the default. */
  fixes?: Record<string, string>;
  axe?: {
    /** axe-core tags to run. */
    tags?: string[];
    /** Per-rule switches: `{ "color-contrast": { "enabled": false } }`. */
    rules?: Record<string, { enabled: boolean }>;
    /** Selectors to leave out of every check. */
    exclude?: string[];
  };
  /** Keyboard checks: tab through each story and report invisible focus and keyboard traps. */
  focus?: boolean;
  /** Most Tab presses per story. */
  maxTabs?: number;
  /** Story tags that skip the rendered checks. */
  skipTags?: string[];
  /** The element stories render into. */
  root?: string;
  /** Stories checked at the same time. */
  concurrency?: number;
  /** Milliseconds to wait for a story to render and its `play` function to finish. */
  timeout?: number;
}

export interface ResolvedConfig extends Required<
  Omit<GateConfig, "axe" | "designSystem" | "fixes">
> {
  /** Folder of the config file; every path is relative to it. */
  cwd: string;
  designSystem: DesignSystemComponents;
  fixes: Record<string, string>;
  axe: { tags: string[]; rules: Record<string, { enabled: boolean }>; exclude: string[] };
}

export const CONFIG_FILE = "a11y-gate.config.json";

export const DEFAULT_REACT_COMPONENTS: DesignSystemComponents = {
  button: "Button",
  link: "Link",
  iconButton: "IconButton",
  image: "Image",
  textField: "TextField",
  select: "Select",
  checkbox: "Checkbox",
  heading: "Heading",
  dialog: "Dialog",
};

export const DEFAULT_ANGULAR_COMPONENTS: DesignSystemComponents = {
  button: "ds-button",
  link: "ds-link",
  iconButton: "ds-icon-button",
  image: "ds-image",
  textField: "ds-text-field",
  select: "ds-select",
  checkbox: "ds-checkbox",
  heading: "ds-heading",
  dialog: "ds-dialog",
};

export const DEFAULT_AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const FRAMEWORK_DEFAULTS: Record<Framework, Pick<ResolvedConfig, "components" | "stories">> = {
  react: {
    components: ["src/**/*.{tsx,jsx}"],
    stories: ["src/**/*.stories.{tsx,jsx,ts,js,mdx}"],
  },
  angular: {
    components: ["{src,projects}/**/*.component.ts"],
    stories: ["{src,projects}/**/*.stories.{ts,mdx}"],
  },
};

export class ConfigError extends Error {}

/** Reads `a11y-gate.config.json` (or `file`) from `cwd` and fills in the defaults. A missing file is fine. */
export function loadConfig(cwd: string, file?: string): ResolvedConfig {
  const configPath = path.resolve(cwd, file ?? CONFIG_FILE);
  let raw: GateConfig = {};
  if (existsSync(configPath)) {
    try {
      raw = JSON.parse(readFileSync(configPath, "utf8")) as GateConfig;
    } catch (error) {
      throw new ConfigError(`${configPath} is not valid JSON: ${(error as Error).message}`);
    }
  } else if (file) {
    throw new ConfigError(`${configPath} does not exist`);
  }
  return resolveConfig(raw, file ? path.dirname(configPath) : cwd);
}

export function resolveConfig(raw: GateConfig, cwd: string): ResolvedConfig {
  const framework: Framework =
    raw.framework ?? (existsSync(path.join(cwd, "angular.json")) ? "angular" : "react");
  if (framework !== "react" && framework !== "angular") {
    throw new ConfigError(
      `framework must be "react" or "angular", not ${JSON.stringify(framework)}`,
    );
  }
  const defaults = FRAMEWORK_DEFAULTS[framework];
  return {
    cwd,
    framework,
    components: raw.components ?? defaults.components,
    ignore: raw.ignore ?? [
      "**/*.stories.*",
      "**/*.{test,spec}.*",
      "**/__tests__/**",
      "**/*.d.ts",
      "**/index.{ts,tsx,js,jsx}",
    ],
    stories: raw.stories ?? defaults.stories,
    storybookDir: raw.storybookDir ?? "storybook-static",
    baseline: raw.baseline ?? "a11y-baseline.json",
    alwaysRunOn: raw.alwaysRunOn ?? [".storybook/**"],
    designSystem: {
      ...(framework === "angular" ? DEFAULT_ANGULAR_COMPONENTS : DEFAULT_REACT_COMPONENTS),
      ...raw.designSystem,
    },
    focusRing: raw.focusRing ?? "the design system's focus ring (its :focus-visible style)",
    fixes: raw.fixes ?? {},
    axe: {
      tags: raw.axe?.tags ?? DEFAULT_AXE_TAGS,
      rules: raw.axe?.rules ?? {},
      exclude: raw.axe?.exclude ?? [],
    },
    focus: raw.focus ?? true,
    maxTabs: raw.maxTabs ?? 50,
    skipTags: raw.skipTags ?? ["skip-a11y"],
    root: raw.root ?? "#storybook-root",
    concurrency: Math.max(1, raw.concurrency ?? 4),
    timeout: raw.timeout ?? 15_000,
  };
}
