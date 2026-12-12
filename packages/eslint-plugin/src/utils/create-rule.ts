import { ESLintUtils } from "@typescript-eslint/utils";

/** Base URL for rule documentation. */
export const DOCS_BASE_URL =
  "https://github.com/davidpeled/accessibility-linters/blob/main/docs/eslint-plugin/rules";

/** The frameworks a rule applies to. A rule for both reads JSX and Angular templates. */
export type Framework = "react" | "angular";

export interface A11yRuleDocs {
  /** Whether the rule is enabled in the `recommended`, `react` and `angular` presets (for its frameworks). */
  recommended?: boolean;
  /** The presets the rule belongs to. A rule without `frameworks` belongs to every preset. */
  frameworks?: Framework[];
  /** The WCAG 2.2 success criteria the rule protects, such as `["2.1.1", "4.1.2"]`. */
  criteria?: string[];
  /** For a rule wrapped from another plugin: that plugin's rule id, such as `jsx-a11y/alt-text`. */
  wraps?: string;
  /** Whether the rule needs type information (parserOptions.projectService). */
  requiresTypeChecking?: boolean;
}

/**
 * Factory for every rule in this plugin. Gives rules typed options,
 * typed message ids and a docs URL derived from the rule name.
 */
export const createRule = ESLintUtils.RuleCreator<A11yRuleDocs>(
  (name) => `${DOCS_BASE_URL}/${name}.md`,
);
