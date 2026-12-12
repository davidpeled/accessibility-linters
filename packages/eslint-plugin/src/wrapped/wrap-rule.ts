import type { TSESLint } from "@typescript-eslint/utils";
import type { A11yRuleDocs, Framework } from "../utils/create-rule.js";
import { guidance, interpolate } from "../utils/messages.js";
import { componentsFor, getSettings } from "../utils/settings.js";
import type { WrappedGuidance } from "./guidance.js";

export const WRAPPED_DOCS_URL =
  "https://github.com/davidpeled/accessibility-linters/blob/main/docs/eslint-plugin/wrapped-rules.md";

export type A11yRule = TSESLint.RuleModule<string, readonly unknown[], A11yRuleDocs>;

/** A rule from another plugin, as loaded at runtime. */
export type UpstreamRule = TSESLint.RuleModule<string, readonly unknown[]>;

type Descriptor = TSESLint.ReportDescriptor<string> & {
  message?: string;
  data?: Record<string, unknown>;
};

interface WrapOptions {
  /** This plugin's name for the rule, such as `jsx-a11y/alt-text`. */
  name: string;
  framework: Framework;
  recommended: boolean;
  guidance: WrappedGuidance;
  /**
   * Whether the upstream rule can run on this file. Rules that need another parser (angular-eslint's template
   * rules need `@angular-eslint/template-parser`) return nothing on other files, so one preset covers `*.ts` and
   * `*.html` without a `files` split.
   */
  runsOn?: (sourceCode: Readonly<TSESLint.SourceCode>) => boolean;
}

/**
 * Wraps a rule of eslint-plugin-jsx-a11y or angular-eslint so that its reports end with the WCAG criteria and the
 * design system's fix. The upstream rule runs unchanged, with a context whose `report` appends the guidance. The
 * context also brings back the methods ESLint 10 removed (`getSourceCode()`, `getFilename()` ...), which older
 * upstream rules still call.
 */
export function wrapRule(upstream: UpstreamRule, options: WrapOptions): A11yRule {
  const { name, framework, recommended } = options;
  const upstreamMessages: Record<string, string> = upstream.meta.messages ?? {};
  return {
    meta: {
      ...upstream.meta,
      docs: {
        description: upstream.meta.docs?.description ?? name,
        url: `${WRAPPED_DOCS_URL}#${name.replace(/[^a-z0-9-]/g, "")}`,
        recommended,
        frameworks: [framework],
        criteria: options.guidance.criteria,
        wraps: name,
      },
    },
    defaultOptions: upstream.defaultOptions ?? [],
    create(context) {
      if (options.runsOn && !options.runsOn(context.sourceCode)) return {};
      const settings = getSettings(context);
      const fix =
        settings.fixes.get(name) ?? options.guidance.fix(componentsFor(settings, framework));
      const suffix = guidance(options.guidance.criteria, fix);
      const report = (descriptor: Descriptor) => {
        const { messageId, message, data, ...rest } = descriptor;
        const base =
          message ?? (messageId === undefined ? undefined : upstreamMessages[messageId]) ?? name;
        context.report({
          ...rest,
          message: `${interpolate(base, data).replace(/\s+$/, "")} ${suffix}`,
        } as unknown as TSESLint.ReportDescriptor<string>);
      };
      const { sourceCode } = context;
      const proxy = Object.create(context, {
        report: { value: report },
        getSourceCode: { value: () => sourceCode },
        getFilename: { value: () => context.filename },
        getPhysicalFilename: { value: () => context.physicalFilename },
        getCwd: { value: () => context.cwd },
        getScope: { value: () => sourceCode.getScope(sourceCode.ast) },
        parserServices: { get: () => sourceCode.parserServices },
      }) as typeof context;
      return upstream.create(proxy);
    },
  };
}
