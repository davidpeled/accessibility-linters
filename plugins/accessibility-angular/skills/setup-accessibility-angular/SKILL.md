---
name: setup-accessibility-angular
description: Add the accessibility gate to an Angular component library or app. Installs eslint-plugin-a11y-gate (angular-eslint's accessibility template rules plus design-system rules with WCAG fix messages) and storybook-a11y-gate (axe-core and keyboard checks on the Storybook stories a PR changes, a story for every new component), maps the design system's selectors, records baselines so only new violations fail, and adds a CI workflow. Use when the user wants to enforce accessibility in an Angular project, gate PRs on WCAG, or change how strictly the a11y-gate checks fail.
argument-hint: "[error|warn] [static|full]"
---

# Set up the accessibility gate (Angular)

The gate has two layers. Set up both unless the user asks for one:

- **Static** ([`eslint-plugin-a11y-gate`](https://www.npmjs.com/package/eslint-plugin-a11y-gate)): runs
  angular-eslint's accessibility template rules plus design-system rules (`<ds-icon-button>` needs `aria-label`;
  use `<ds-button>`, not `<div (click)>`; no `outline: none` in templates or component styles). Every message
  ends with the WCAG criterion and the approved component or input.
- **Rendered** ([`storybook-a11y-gate`](https://www.npmjs.com/package/storybook-a11y-gate)): renders the
  Storybook stories of the components a PR changed in Chromium, runs axe-core and keyboard focus checks
  (contrast, computed roles, invisible focus, keyboard traps), requires a story for every new component, and fails
  only on violations missing from the committed baseline.

Full docs: https://github.com/davidpeled/accessibility-linters

Work through the steps in order. Every step should leave the project's lint and test runs working.

## 1. Choose the severity and the layers

If the user already named them (in their request or as arguments: `error`/`warn`, `static`/`full`), use them.
Otherwise ask once, and recommend **error** and **full**:

| Choice            | What happens                                                                          |
| ----------------- | ------------------------------------------------------------------------------------- |
| `error` (default) | A new violation fails `ng lint`/`eslint` and the CI job. Existing ones are baselined. |
| `warn`            | ESLint prints violations but passes; the rendered check reports but CI does not fail. |
| `full` (default)  | Static and rendered layers, the story gate and the CI workflow.                       |
| `static`          | Only the ESLint plugin (no Storybook needed).                                         |

## 2. Inspect the project

Before changing anything, find out:

- **Package manager**: `pnpm-lock.yaml` means pnpm, `yarn.lock` yarn, `bun.lockb`/`bun.lock` bun, otherwise
  npm. In a workspace with several projects (`angular.json` `projects`), work in the library that holds the
  components.
- **ESLint**: the plugin needs ESLint 9 or 10 with a flat config (`eslint.config.*`). If the project still uses
  `.eslintrc*`, stop and tell the user it must migrate first (`ng update @angular-eslint/schematics` or
  `npx @eslint/migrate-config .eslintrc.json`); do not migrate without their go-ahead. The config must parse
  `*.html` with `@angular-eslint/template-parser` and inline templates with `angular.processInlineTemplates`
  (`ng add @angular-eslint/schematics` sets both up). If it uses `angular.configs.templateAccessibility`, the
  `angular` preset replaces it (same rules, WCAG messages); remove it so rules do not report twice.
- **Design system**: find the components that replace native controls: the `selector` of each
  `@Component({ selector })` in a library under `projects/` or `src/lib`, or Angular Material. Note the selector
  for each job: button, link, icon-only button, image, text field, select, checkbox, heading, dialog, and how
  focus is styled (a focus-ring mixin or token). Note the input an icon button takes for its name
  (`aria-label`, `[label]` ...). Attribute selectors such as `button[mat-icon-button]` work too (step 4).
- **Storybook** (for `full`): `.storybook/main.*` and `@storybook/angular`, version 7 or later (the gate reads
  `index.json`). Note the story glob in `main.*` and the `build-storybook` target in `angular.json`. If there is
  no Storybook, tell the user the rendered layer needs one, and offer `npx storybook@latest init` or the `static`
  layer only.
- **CI**: `.github/workflows/*.yml` for GitHub Actions. Other CI systems: write the commands from step 8 into
  their config.

## 3. Install

```sh
npm install --save-dev eslint-plugin-a11y-gate @angular-eslint/eslint-plugin-template @angular-eslint/template-parser   # static
npm install --save-dev storybook-a11y-gate playwright && npx playwright install chromium   # full
```

Use the project's package manager. Keep `@angular-eslint/*` on the version the project already has (the
`angular-eslint` package pins them together).

## 4. Add the plugin to the flat config

Add the preset after the angular-eslint entries (one entry covers `*.ts` and `*.html`: the template rules only
run on templates), and map the design system you found:

```js
// eslint.config.js
import a11y from "eslint-plugin-a11y-gate";

export default tseslint.config(
  // ...existing entries for **/*.ts (processInlineTemplates) and **/*.html (templateRecommended)
  a11y.configs.angular, // angular-eslint accessibility + design-system rules, all at "error"
  {
    settings: {
      a11yGate: {
        templateComponents: {
          button: "acme-button",
          iconButton: "acme-icon-button",
          image: "acme-image",
        },
        focusRing: "the focus-ring mixin from styles/_tokens.scss",
      },
    },
  },
);
```

- Only list the jobs the design system has; the rest keep their defaults (`ds-button`, `ds-icon-button` ...).
- `templateComponents` holds selectors; `components` (JSX names) is not used in templates.
- Angular Material or other attribute selectors:
  `"a11y-gate/require-accessible-name": ["error", { components: { "button[mat-icon-button]": { props: ["aria-label"], criteria: ["4.1.2"] } } }]`.
  A prop matches `aria-label="..."`, `[attr.aria-label]` and an `[ariaLabel]` input.
- To point a fix at house documentation, set `settings.a11yGate.fixes`, keyed by rule name without the prefix
  (`"template/alt-text"`).

For **warn**, add after the preset:

```js
{ rules: Object.fromEntries(Object.keys(a11y.configs.angular.rules).map((rule) => [rule, "warn"])) },
```

Keep the project's config style. Scope with `files` if the config also lints non-UI code.

## 5. Record the static baseline

Run the project's lint once (`ng lint` or `npx eslint .`). If there are `a11y-gate/*` errors in existing code,
record them so only new ones fail (ESLint 9.24+):

```sh
npx eslint . --suppress-all     # writes eslint-suppressions.json
```

Commit `eslint-suppressions.json`. Tell the user `npx eslint . --prune-suppressions` shrinks it after fixes.
Skip this step for `warn`.

## 6. Configure the rendered layer (full)

Create `a11y-gate.config.json` in the folder the commands run from (the workspace root, usually):

```json
{
  "framework": "angular",
  "components": ["projects/ui/src/lib/**/*.component.ts"],
  "stories": ["projects/ui/src/**/*.stories.ts"],
  "storybookDir": "storybook-static",
  "baseline": "a11y-baseline.json",
  "designSystem": {
    "button": "acme-button",
    "iconButton": "acme-icon-button",
    "image": "acme-image"
  },
  "focusRing": "the focus-ring mixin from styles/_tokens.scss",
  "fixes": { "color-contrast": "use a text/background pair from styles/_tokens.scss" }
}
```

Match `components` and `stories` to the project's folders and `main.*` story glob. Use the same selectors as in
step 4. A change to `button.component.html` or `.scss` re-checks the stories of `button.component.ts`. Add
`"alwaysRunOn": [".storybook/**", "src/styles/**"]` for files whose change should re-check every story. Add
scripts:

```json
"build-storybook": "ng run ui:build-storybook",
"a11y:stories": "storybook-a11y-gate stories --base origin/main",
"a11y:render": "storybook-a11y-gate render --base origin/main"
```

The output folder of `build-storybook` must match `storybookDir` (set `outputDir` in `angular.json`).

## 7. Record the rendered baseline (full)

```sh
npm run build-storybook
npx storybook-a11y-gate stories --all                          # components without a story today
npx storybook-a11y-gate render --all --update-baseline         # every story; writes a11y-baseline.json
```

Commit `a11y-baseline.json`. Only components added after today must have a story; list the ones without one
for the user, but do not write stories unless asked (the `a11y-story-writer` agent can). Add the Storybook output
folder to `.gitignore`.

## 8. Add the CI workflow (full)

Create `.github/workflows/accessibility.yml` (adapt the package manager and working directory):

```yaml
name: Accessibility
on:
  pull_request:
permissions:
  contents: read
jobs:
  a11y:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
        with:
          fetch-depth: 0 # the gate diffs against the PR base
      - uses: actions/setup-node@v7
        with:
          node-version: 24
          cache: npm
      - run: npm ci
      - run: npx eslint . --max-warnings 0
      - name: Every new component has a story
        run: npx storybook-a11y-gate stories --base "origin/${{ github.base_ref }}"
      - run: npx playwright install --with-deps chromium
      - run: npm run build-storybook
      - name: No new violations in changed components
        run: npx storybook-a11y-gate render --base "origin/${{ github.base_ref }}"
```

For **warn**, add `continue-on-error: true` to the two gate steps. The gate prints GitHub annotations on the
changed story files and a table in the job summary.

## 9. Run it and report

Run lint, then (full) the two gate commands against the default branch. Tell the user:

- the severity and layers you set up, and the files you changed;
- how many `a11y-gate/*` problems ESLint found, grouped by rule, and how many went into the baselines;
- the selectors you mapped and anything you could not map;
- (full) how many stories were checked and the components that have no story yet.

Do not fix the violations unless the user asks; the `a11y-violation-fixer` agent can. If there are many,
suggest fixing by impact: `require-accessible-name`, `template/alt-text` and `button-name` (names), then
`prefer-design-system-component` and `template/click-events-have-key-events` (keyboard), then contrast and focus.
