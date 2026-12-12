---
name: setup-accessibility-react
description: Add the accessibility gate to a React component library or app. Installs eslint-plugin-a11y-gate (jsx-a11y plus design-system rules with WCAG fix messages) and storybook-a11y-gate (axe-core and keyboard checks on the Storybook stories a PR changes, a story for every new component), maps the design system's components, records baselines so only new violations fail, and adds a CI workflow. Use when the user wants to enforce accessibility in a React project, gate PRs on WCAG, or change how strictly the a11y-gate checks fail.
argument-hint: "[error|warn] [static|full]"
---

# Set up the accessibility gate (React)

The gate has two layers. Set up both unless the user asks for one:

- **Static** ([`eslint-plugin-a11y-gate`](https://www.npmjs.com/package/eslint-plugin-a11y-gate)): runs
  eslint-plugin-jsx-a11y's rules plus design-system rules (`<IconButton>` needs `aria-label`; use `<Button>`, not
  `<div onClick>`; no `outline: none`). Every message ends with the WCAG criterion and the approved component or
  prop.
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
| `error` (default) | A new violation fails `eslint` and the CI job. Existing ones are in the baselines.    |
| `warn`            | ESLint prints violations but passes; the rendered check reports but CI does not fail. |
| `full` (default)  | Static and rendered layers, the story gate and the CI workflow.                       |
| `static`          | Only the ESLint plugin (no Storybook needed).                                         |

## 2. Inspect the project

Before changing anything, find out:

- **Package manager**: `pnpm-lock.yaml` means pnpm, `yarn.lock` yarn, `bun.lockb`/`bun.lock` bun, otherwise
  npm. In a monorepo, work in the package that holds the components.
- **ESLint**: the plugin needs ESLint 9 or 10 with a flat config (`eslint.config.*`). If the project still uses
  `.eslintrc*`, stop and tell the user it must migrate first (`npx @eslint/migrate-config .eslintrc.json`); do not
  migrate without their go-ahead. If it already uses `eslint-plugin-jsx-a11y` directly, the `react` preset
  replaces that entry (same rules, WCAG messages); remove the old one so rules do not report twice.
- **Design system**: find the components that replace native controls. Look in `src/components`, a `ui`
  package, or imports such as `@acme/ui`. Note the names for each job: button, link, icon-only button, image,
  text field, select, checkbox, heading, dialog, and how focus is styled (a `focusRing` token or mixin). Note the
  prop an icon button takes for its name (`aria-label`, `label` ...).
- **Storybook** (for `full`): `.storybook/main.*` and a `storybook` dependency, version 7 or later (the gate reads
  `index.json`). Note the story glob in `main.*` and the build command. If there is no Storybook, tell the user
  the rendered layer needs one, and offer `npx storybook@latest init` or the `static` layer only.
- **CI**: `.github/workflows/*.yml` for GitHub Actions. Other CI systems: write the commands from step 8 into
  their config.

## 3. Install

```sh
npm install --save-dev eslint-plugin-a11y-gate eslint-plugin-jsx-a11y          # static
npm install --save-dev storybook-a11y-gate playwright && npx playwright install chromium   # full
```

Use the project's package manager. With ESLint 10, npm rejects jsx-a11y's peer range (it lists ESLint up to 9);
add this to `package.json` and install again:

```json
"overrides": { "eslint-plugin-jsx-a11y": { "eslint": "$eslint" } }
```

(pnpm: `pnpm.peerDependencyRules.allowedVersions`; yarn: `packageExtensions`.)

## 4. Add the plugin to the flat config

Add the preset after the configs that parse TypeScript and JSX, and map the design system you found:

```js
// eslint.config.js
import a11y from "eslint-plugin-a11y-gate";

export default [
  // ...existing configs
  a11y.configs.react, // jsx-a11y recommended + design-system rules, all at "error"
  {
    settings: {
      a11yGate: {
        components: {
          button: "Button",
          link: "Link",
          iconButton: "IconButton",
          image: "Image",
          textField: "TextField",
        },
        focusRing: "the focusRing mixin from src/tokens.ts",
      },
    },
  },
];
```

- Only list the jobs the design system has; the rest keep their defaults.
- If the icon button's name prop is not `aria-label`, `aria-labelledby` or `label`, configure it:
  `"a11y-gate/require-accessible-name": ["error", { components: { IconButton: { props: ["title"], criteria: ["4.1.2"] } } }]`.
- To point a fix at house documentation, set `settings.a11yGate.fixes`, keyed by rule name without the prefix.

For **warn**, add after the preset:

```js
{ rules: Object.fromEntries(Object.keys(a11y.configs.react.rules).map((rule) => [rule, "warn"])) },
```

Keep the project's config style (CommonJS, `defineConfig`, TypeScript config file). Scope with `files` if the
config also lints non-UI code.

## 5. Record the static baseline

Run the project's lint once. If there are `a11y-gate/*` errors in existing code, record them so only new ones
fail (ESLint 9.24+):

```sh
npx eslint . --suppress-all     # writes eslint-suppressions.json
```

Commit `eslint-suppressions.json`. Tell the user `npx eslint . --prune-suppressions` shrinks it after fixes.
Skip this step for `warn`.

## 6. Configure the rendered layer (full)

Create `a11y-gate.config.json` next to `package.json`:

```json
{
  "framework": "react",
  "components": ["src/components/**/*.tsx"],
  "stories": ["src/**/*.stories.tsx"],
  "storybookDir": "storybook-static",
  "baseline": "a11y-baseline.json",
  "designSystem": { "button": "Button", "iconButton": "IconButton", "image": "Image" },
  "focusRing": "the focusRing mixin from src/tokens.ts",
  "fixes": { "color-contrast": "use a text/background pair from src/tokens.ts" }
}
```

Match `components` and `stories` to the project's folders and `main.*` story glob. Use the same component
names as in step 4. Add `"alwaysRunOn": [".storybook/**", "src/tokens/**"]` for files whose change should
re-check every story. Add scripts:

```json
"build-storybook": "storybook build --test",
"a11y:stories": "storybook-a11y-gate stories --base origin/main",
"a11y:render": "storybook-a11y-gate render --base origin/main"
```

## 7. Record the rendered baseline (full)

```sh
npm run build-storybook
npx storybook-a11y-gate stories --all                          # components without a story today
npx storybook-a11y-gate render --all --update-baseline         # every story; writes a11y-baseline.json
```

Commit `a11y-baseline.json`. Only components added after today must have a story; list the ones without one
for the user, but do not write stories unless asked (the `a11y-story-writer` agent can). Add
`storybook-static/` to `.gitignore`.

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
- the component names you mapped and anything you could not map;
- (full) how many stories were checked and the components that have no story yet.

Do not fix the violations unless the user asks; the `a11y-violation-fixer` agent can. If there are many,
suggest fixing by impact: `require-accessible-name` and `button-name`/`image-alt` (names), then
`prefer-design-system-component` (keyboard), then contrast and focus.
