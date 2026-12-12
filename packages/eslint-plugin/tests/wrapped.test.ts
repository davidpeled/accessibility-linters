import templateParser from "@angular-eslint/template-parser";
import { Linter } from "eslint";
import { describe, expect, it } from "vitest";
import plugin from "../src/index.js";
import { ANGULAR_TEMPLATE_GUIDANCE, JSX_A11Y_GUIDANCE } from "../src/wrapped/guidance.js";
import { loaded, loadUpstream, UPSTREAMS, wrappedPresetRules } from "../src/wrapped/index.js";
import type { UpstreamRule } from "../src/wrapped/wrap-rule.js";

const linter = new Linter();

const lintTsx = (code: string, settings?: Record<string, unknown>) =>
  linter.verify(
    code,
    [
      {
        files: ["**/*.tsx"],
        languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
        ...(settings ? { settings } : {}),
      },
      plugin.configs.react as Linter.Config,
    ],
    "component.tsx",
  );

const lintHtml = (code: string) =>
  linter.verify(
    code,
    [
      { files: ["**/*.html"], languageOptions: { parser: templateParser } },
      plugin.configs.angular as Linter.Config,
    ],
    "component.html",
  );

describe("wrapped eslint-plugin-jsx-a11y", () => {
  it("adds the WCAG criterion and the design-system fix to upstream messages", () => {
    const [message] = lintTsx('const a = <img src="x.png" />;');
    expect(message?.ruleId).toBe("a11y-gate/jsx-a11y/alt-text");
    expect(message?.message).toMatch(/^img elements must have an alt prop/);
    expect(message?.message).toContain(
      'WCAG 1.1.1 Non-text Content, Level A. Fix: use <Image> with an alt prop (alt="" when decorative).',
    );
  });

  it("names the components from settings.a11yGate and honors settings.a11yGate.fixes", () => {
    const messages = lintTsx("const a = <a onClick={go}>Go</a>;", {
      a11yGate: {
        components: { button: "AcmeButton" },
        fixes: { "jsx-a11y/anchor-is-valid": "use <AcmeLink to>" },
      },
    });
    const byRule = new Map(messages.map((m) => [m.ruleId, m.message]));
    expect(byRule.get("a11y-gate/jsx-a11y/anchor-is-valid")).toContain("Fix: use <AcmeLink to>.");
    expect(byRule.get("a11y-gate/prefer-design-system-component")).toContain("use <AcmeButton>");
  });

  it("keeps upstream options from the jsx-a11y recommended config", () => {
    const entry = plugin.configs.react.rules?.["a11y-gate/jsx-a11y/interactive-supports-focus"];
    expect(entry).toEqual(["error", { tabbable: expect.any(Array) as unknown }]);
  });

  it("leaves rules that jsx-a11y turns off out of the preset but registers them", () => {
    expect(plugin.configs.react.rules).not.toHaveProperty(
      "a11y-gate/jsx-a11y/anchor-ambiguous-text",
    );
    expect(plugin.rules).toHaveProperty(["jsx-a11y/anchor-ambiguous-text"]);
  });

  it("wraps every guided rule the installed version has", () => {
    expect(Object.keys(loaded.react!.rules).sort()).toEqual(
      Object.keys(JSX_A11Y_GUIDANCE)
        .map((rule) => `jsx-a11y/${rule}`)
        .sort(),
    );
  });
});

describe("wrapped angular-eslint template rules", () => {
  it("adds the WCAG criterion and the design-system fix", () => {
    const messages = lintHtml('<img src="x.png"><div (click)="go()"></div>');
    const ids = messages.map((m) => m.ruleId);
    expect(ids).toContain("a11y-gate/template/alt-text");
    expect(ids).toContain("a11y-gate/template/click-events-have-key-events");
    expect(ids).toContain("a11y-gate/prefer-design-system-component");
    const alt = messages.find((m) => m.ruleId === "a11y-gate/template/alt-text")!;
    expect(alt.message).toContain("WCAG 1.1.1 Non-text Content, Level A. Fix: use <ds-image>");
  });

  it("turns on every guided template rule", () => {
    expect(Object.keys(wrappedPresetRules("angular", "x")).sort()).toEqual(
      Object.keys(ANGULAR_TEMPLATE_GUIDANCE)
        .map((rule) => `x/template/${rule}`)
        .sort(),
    );
  });
});

describe("wrapRule", () => {
  const calls: string[] = [];
  const legacy: UpstreamRule = {
    meta: {
      type: "problem",
      messages: { bad: "Bad {{ what }} {{ unknown }}  " },
      schema: [],
    },
    defaultOptions: [],
    create(context) {
      const ctx = context as unknown as Record<string, () => unknown>;
      calls.push(
        typeof ctx["getSourceCode"]!() === "object" ? "sourceCode" : "none",
        String(ctx["getFilename"]!()),
        String(ctx["getPhysicalFilename"]!()),
        typeof ctx["getCwd"]!(),
        typeof ctx["getScope"]!(),
        typeof (context as unknown as { parserServices: unknown }).parserServices,
      );
      return {
        Program(node) {
          context.report({ node, messageId: "bad", data: { what: "thing" } });
          (context.report as (d: object) => void)({ loc: node.loc, message: "Plain message" });
          (context.report as (d: object) => void)({ node, messageId: "missing" });
        },
      };
    },
  };
  const upstream = loadUpstream(
    {
      ...UPSTREAMS[0]!,
      prefix: "legacy",
      guidance: { rule: { criteria: ["2.4.7"], fix: () => "do it" } },
    },
    { rules: { rule: legacy } },
  )!;

  it("turns rules on when the upstream has no recommended config", () => {
    expect(upstream.preset).toEqual({ "legacy/rule": "error" });
    expect(upstream.rules["legacy/rule"]?.meta.docs).toMatchObject({
      description: "legacy/rule",
      url: expect.stringContaining("wrapped-rules.md#legacyrule") as unknown,
      criteria: ["2.4.7"],
      wraps: "legacy/rule",
    });
  });

  it("shims the context methods ESLint 10 removed and rewrites every report", () => {
    const messages = new Linter().verify(
      "const a = 1;",
      [
        {
          plugins: { x: { rules: upstream.rules } },
          rules: { "x/legacy/rule": "error" },
        } as unknown as Linter.Config,
      ],
      "file.js",
    );
    expect(calls).toEqual(["sourceCode", "file.js", "file.js", "string", "object", "object"]);
    const suffix = "WCAG 2.4.7 Focus Visible, Level AA. Fix: do it.";
    expect(messages.map((m) => m.message)).toEqual([
      `Bad thing {{ unknown }} ${suffix}`,
      `Plain message ${suffix}`,
      `legacy/rule ${suffix}`,
    ]);
  });

  it("returns null for an upstream that is not installed, and the preset says how to install it", () => {
    expect(loadUpstream(UPSTREAMS[0]!, null)).toBeNull();
    expect(() => wrappedPresetRules("react", "a11y-gate", {})).toThrow(
      /wraps eslint-plugin-jsx-a11y, which is not installed\. Run: npm install --save-dev eslint-plugin-jsx-a11y/,
    );
  });

  it("reads `configs.recommended` and default exports", () => {
    const fake = {
      default: {
        rules: { rule: legacy, other: legacy },
        configs: { recommended: { rules: { "p/rule": ["warn", { a: 1 }], "p/other": 0 } } },
      },
    };
    const result = loadUpstream(
      {
        ...UPSTREAMS[0]!,
        prefix: "p",
        guidance: {
          rule: { criteria: [], fix: () => "" },
          other: { criteria: [], fix: () => "" },
          absent: { criteria: [], fix: () => "" },
        },
      },
      fake.default,
    )!;
    expect(result.preset).toEqual({ "p/rule": ["error", { a: 1 }] });
    expect(Object.keys(result.rules)).toEqual(["p/rule", "p/other"]);
  });
});
