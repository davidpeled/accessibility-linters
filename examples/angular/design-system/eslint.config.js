// The config an Angular design system would use. The repo's tests build the same config in
// packages/eslint-plugin/tests/examples.test.ts.
import a11y from "eslint-plugin-a11y-gate";
import angular from "angular-eslint";
import tseslint from "typescript-eslint";

export default tseslint.config(
  {
    files: ["**/*.ts"],
    extends: [...tseslint.configs.recommended, ...angular.configs.tsRecommended],
    processor: angular.processInlineTemplates,
  },
  {
    files: ["**/*.html"],
    extends: [...angular.configs.templateRecommended],
  },
  a11y.configs.angular,
  {
    settings: {
      a11yGate: {
        templateComponents: {
          button: "ds-button",
          iconButton: "ds-icon-button",
          image: "ds-image",
        },
      },
    },
  },
);
