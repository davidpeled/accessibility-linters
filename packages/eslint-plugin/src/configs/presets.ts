import type { TSESLint } from "@typescript-eslint/utils";
import type { Framework } from "../utils/create-rule.js";
import { ownRules, type A11yRule } from "../rules/index.js";

/** The prefix of every rule in a user's config: `a11y-gate/<rule>`. */
export const PREFIX = "a11y-gate";

/**
 * Every own rule whose `meta.docs.recommended` is true and that applies to `framework`, at severity "error".
 * Without a framework: only the rules that apply to every framework.
 */
export function presetRules(
  framework?: Framework,
  from: Record<string, A11yRule> = ownRules,
): TSESLint.Linter.RulesRecord {
  return Object.fromEntries(
    Object.entries(from)
      .filter(([, rule]) => rule.meta.docs?.recommended === true)
      .filter(([, rule]) => {
        const frameworks = rule.meta.docs?.frameworks;
        return !frameworks || (framework !== undefined && frameworks.includes(framework));
      })
      .map(([name]) => [`${PREFIX}/${name}`, "error" as const]),
  );
}
