import templateParser from "@angular-eslint/template-parser";
import { RuleTester } from "@typescript-eslint/rule-tester";
import * as vitest from "vitest";

// Wire the typescript-eslint RuleTester into Vitest.
RuleTester.afterAll = vitest.afterAll;
RuleTester.describe = vitest.describe;
RuleTester.describeSkip = vitest.describe.skip;
RuleTester.it = vitest.it;
RuleTester.itOnly = vitest.it.only;
RuleTester.itSkip = vitest.it.skip;

/**
 * A RuleTester that parses TypeScript and JSX. Test cases default to `file.tsx`.
 * Pass `settings` to test `settings.localization`.
 */
export function createRuleTester(settings?: Record<string, unknown>): RuleTester {
  return new RuleTester({
    languageOptions: {
      parserOptions: {
        ecmaVersion: "latest",
        sourceType: "module",
        ecmaFeatures: { jsx: true },
      },
    },
    defaultFilenames: { ts: "file.ts", tsx: "file.tsx" },
    ...(settings ? { settings } : {}),
  });
}

/** A RuleTester that parses Angular templates. Test cases need `filename: "<name>.html"` or use the default. */
export function createTemplateRuleTester(settings?: Record<string, unknown>): RuleTester {
  return new RuleTester({
    languageOptions: { parser: templateParser },
    defaultFilenames: { ts: "file.component.html", tsx: "file.component.html" },
    ...(settings ? { settings } : {}),
  });
}
