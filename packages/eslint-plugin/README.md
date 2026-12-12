# eslint-plugin-a11y-gate

[![npm](https://img.shields.io/npm/v/eslint-plugin-a11y-gate)](https://www.npmjs.com/package/eslint-plugin-a11y-gate)
[![CI](https://github.com/davidpeled/accessibility-linters/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/davidpeled/accessibility-linters/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/davidpeled/accessibility-linters/blob/main/LICENSE)

The static layer of an accessibility gate for React and Angular component libraries. It wraps the accessibility
rules of [eslint-plugin-jsx-a11y](https://github.com/jsx-eslint/eslint-plugin-jsx-a11y) (React) and
[angular-eslint](https://github.com/angular-eslint/angular-eslint) (Angular templates), adds rules for your
design system (`<IconButton>` needs `aria-label`; use `<Button>`, not `<div onClick>`), and ends every message
with the WCAG criterion and the approved component or prop:

```
<div> with an event handler is a hand-made control. WCAG 2.1.1 Keyboard, Level A; 4.1.2 Name, Role, Value,
Level A. Fix: use <Button>, which handles focus, keyboard and role.
```

Static checks cannot see contrast, focus order or computed roles. The rendered layer,
[`storybook-a11y-gate`](https://www.npmjs.com/package/storybook-a11y-gate), runs axe-core on your Storybook
stories for that.

> **Pre-1.0.** Until 1.0, a minor version may change what a rule reports or rename a setting (the
> [changelog](https://github.com/davidpeled/accessibility-linters/blob/main/packages/eslint-plugin/CHANGELOG.md)
> says so); a patch version only fixes bugs. Rule names do not change.

## Install

```sh
# React
npm install --save-dev eslint-plugin-a11y-gate eslint-plugin-jsx-a11y eslint
# Angular
npm install --save-dev eslint-plugin-a11y-gate @angular-eslint/eslint-plugin-template @angular-eslint/template-parser eslint
```

Requires ESLint 9 or 10 (flat config). The upstream plugins are optional peer dependencies: install the one for
your framework. eslint-plugin-jsx-a11y 6.10 declares ESLint up to 9 as its peer but runs on ESLint 10 through this
plugin's wrapper; with ESLint 10, add `"overrides": { "eslint-plugin-jsx-a11y": { "eslint": "$eslint" } }` to your
`package.json` so npm accepts it.

## Usage

### React

```js
// eslint.config.js
import a11y from "eslint-plugin-a11y-gate";
import tseslint from "typescript-eslint";

export default [
  ...tseslint.configs.recommended, // any config that parses TypeScript and JSX
  a11y.configs.react,
  {
    settings: {
      a11yGate: { components: { button: "Button", iconButton: "IconButton", image: "Image" } },
    },
  },
];
```

### Angular

```js
// eslint.config.js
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
    extends: [...angular.configs.templateRecommended], // sets @angular-eslint/template-parser
  },
  a11y.configs.angular, // one entry for both: the template rules only run on templates
  { settings: { a11yGate: { templateComponents: { button: "acme-button" } } } },
);
```

If you already use `angular.configs.templateAccessibility`, drop it: the `angular` preset runs the same rules,
with WCAG fix messages.

### Presets

| Preset                | Rules                                                                           |
| --------------------- | ------------------------------------------------------------------------------- |
| `configs.recommended` | The design-system rules below, for any framework; needs neither upstream plugin |
| `configs.react`       | `recommended` + eslint-plugin-jsx-a11y's recommended rules, wrapped             |
| `configs.angular`     | `recommended` + angular-eslint's accessibility template rules, wrapped          |

Every preset sets its rules to `error`; the wrapped rules keep the upstream options. See
[docs/eslint-plugin/wrapped-rules.md](../../docs/eslint-plugin/wrapped-rules.md) for the wrapped rules, their
criteria and fixes, and [examples/](../../examples) for a React and an Angular design system that pass every
rule.

## Rules

| Rule                                                                                                 | React | Angular | Catches                                                        | WCAG                |
| ---------------------------------------------------------------------------------------------------- | :---: | :-----: | -------------------------------------------------------------- | ------------------- |
| [`prefer-design-system-component`](../../docs/eslint-plugin/rules/prefer-design-system-component.md) |   ✓   |    ✓    | `<div onClick>`, `<a (click)>` without href, `role="button"`   | 2.1.1, 4.1.2        |
| [`require-accessible-name`](../../docs/eslint-plugin/rules/require-accessible-name.md)               |   ✓   |    ✓    | `<IconButton>` without `aria-label`, `<Image>` without `alt`   | 1.1.1, 3.3.2, 4.1.2 |
| [`no-focus-outline-removal`](../../docs/eslint-plugin/rules/no-focus-outline-removal.md)             |   ✓   |    ✓    | `style={{ outline: "none" }}`, `` styled.button`outline: 0` `` | 2.4.7               |
| [`jsx-a11y/*`](../../docs/eslint-plugin/wrapped-rules.md) (36 rules)                                 |   ✓   |         | `<img>` without `alt`, `autoFocus`, `<a href="#">` ...         | per rule            |
| [`template/*`](../../docs/eslint-plugin/wrapped-rules.md) (12 rules)                                 |       |    ✓    | `<img>` without `alt`, `(click)` without a key event ...       | per rule            |

## Settings

Every rule reads `settings.a11yGate`. Every field is optional:

```js
{
  settings: {
    a11yGate: {
      // Design-system components used from JSX: named in fix messages and checked by the rules above.
      components: {
        button: "Button", link: "Link", iconButton: "IconButton", image: "Image", textField: "TextField",
        select: "Select", checkbox: "Checkbox", heading: "Heading", dialog: "Dialog",
      },
      // The same jobs as Angular selectors (defaults: ds-button, ds-link, ds-icon-button ...).
      templateComponents: { button: "acme-button", iconButton: "acme-icon-button" },
      // How your design system shows focus, named in focus messages.
      focusRing: "the focusRing mixin from @acme/tokens",
      // Replace the fix text of any rule, own or wrapped (rule name without the a11y-gate/ prefix).
      fixes: { "jsx-a11y/anchor-is-valid": "use <Link to> from @acme/ui" },
    },
  },
}
```

## Baseline: fail only on new violations

Turning the gate on in a large codebase reports every existing problem at once. ESLint 9.24+ has bulk
suppressions for exactly this: record today's violations once, and fail only on new ones.

```sh
npx eslint . --suppress-all   # writes eslint-suppressions.json; commit it
npx eslint .                  # passes; a new violation fails
npx eslint . --prune-suppressions  # after fixing some, shrink the file
```

The rendered layer keeps its own baseline the same way (`storybook-a11y-gate render --update-baseline`).

## Type information

No rule needs type information (`parserOptions.projectService`).
