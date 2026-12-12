import type { TSESLint } from "@typescript-eslint/utils";
import type { A11yRuleDocs } from "../utils/create-rule.js";
import { noFocusOutlineRemoval } from "./no-focus-outline-removal.js";
import { preferDesignSystemComponent } from "./prefer-design-system-component.js";
import { requireAccessibleName } from "./require-accessible-name.js";
// new-rule: imports

/**
 * Registry of the plugin's own rules, keyed by rule name. The wrapped jsx-a11y and angular-eslint rules are added
 * in `src/index.ts`, from `src/wrapped/`.
 *
 * Add new rules with `npm run new-rule <rule-name>`, which creates the rule,
 * its test and its doc, and registers it here.
 */
export type A11yRule = TSESLint.RuleModule<string, readonly unknown[], A11yRuleDocs>;

export const ownRules: Record<string, A11yRule> = {
  "no-focus-outline-removal": noFocusOutlineRemoval,
  "prefer-design-system-component": preferDesignSystemComponent,
  "require-accessible-name": requireAccessibleName,
  // new-rule: entries
};
