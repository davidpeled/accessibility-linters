import type { TSESLint } from "@typescript-eslint/utils";
import { createRequire } from "node:module";
import { PREFIX, presetRules } from "./configs/presets.js";
import { ownRules, type A11yRule } from "./rules/index.js";
import { loaded, wrappedPresetRules } from "./wrapped/index.js";

const require = createRequire(import.meta.url);
const { name, version } = require("../package.json") as { name: string; version: string };

type PresetName = "recommended" | "react" | "angular";

/** Own rules plus the wrapped rules of every upstream plugin that is installed. */
const rules: Record<string, A11yRule> = {
  ...ownRules,
  ...loaded.react?.rules,
  ...loaded.angular?.rules,
};

const plugin = {
  meta: { name, version },
  rules,
  configs: {} as Record<PresetName, TSESLint.FlatConfig.Config>,
} satisfies TSESLint.FlatConfig.Plugin;

const preset = (preset: PresetName, rules: () => TSESLint.Linter.RulesRecord) => {
  let cached: TSESLint.FlatConfig.Config | undefined;
  Object.defineProperty(plugin.configs, preset, {
    enumerable: true,
    get: () =>
      (cached ??= { name: `${PREFIX}/${preset}`, plugins: { [PREFIX]: plugin }, rules: rules() }),
  });
};

/** The plugin's own design-system rules, for any framework. Needs neither upstream plugin. */
preset("recommended", () => presetRules());

/** `recommended` plus eslint-plugin-jsx-a11y's recommended rules, wrapped with WCAG fix messages. */
preset("react", () => ({ ...presetRules("react"), ...wrappedPresetRules("react", PREFIX) }));

/**
 * `recommended` plus angular-eslint's accessibility template rules, wrapped with WCAG fix messages. The template
 * rules only run on files parsed with `@angular-eslint/template-parser` (`*.html` and inline templates).
 */
preset("angular", () => ({ ...presetRules("angular"), ...wrappedPresetRules("angular", PREFIX) }));

export default plugin;
export { rules };
export type { A11yRule } from "./rules/index.js";
export type { A11yGateSettings, DesignSystemComponents } from "./utils/settings.js";
export { WCAG, describeCriterion } from "./utils/wcag.js";
