// @ts-check
import js from "@eslint/js";
import eslintPlugin from "eslint-plugin-eslint-plugin";
import tseslint from "typescript-eslint";

export default tseslint.config(
  {
    ignores: [
      "**/dist/**",
      "**/node_modules/**",
      "**/coverage/**",
      // React and Angular design systems: linted with the plugin's own presets by
      // packages/eslint-plugin/tests/examples.test.ts, not with this repo's config.
      "examples/**",
      // A stand-in for a built Storybook, served to Chromium by the storybook-gate tests.
      "packages/storybook-gate/tests/fixtures/**",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: {
          allowDefaultProject: ["*.js", "scripts/*.mjs"],
        },
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_", caughtErrorsIgnorePattern: "^_" },
      ],
    },
  },
  {
    // Lint rules for the ESLint rule source files themselves.
    files: ["packages/eslint-plugin/src/rules/**/*.ts"],
    ...eslintPlugin.configs.recommended,
  },
  {
    // Runs in the browser through page.evaluate.
    files: ["packages/storybook-gate/src/focus.ts"],
    languageOptions: {
      globals: {
        document: "readonly",
        window: "readonly",
        getComputedStyle: "readonly",
        CSS: "readonly",
      },
    },
  },
  {
    // Node scripts.
    files: ["scripts/**/*.mjs"],
    languageOptions: { globals: { console: "readonly", process: "readonly" } },
  },
  {
    files: ["**/*.js", "**/*.mjs"],
    ...tseslint.configs.disableTypeChecked,
  },
);
