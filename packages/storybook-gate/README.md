# storybook-a11y-gate

[![npm](https://img.shields.io/npm/v/storybook-a11y-gate)](https://www.npmjs.com/package/storybook-a11y-gate)
[![CI](https://github.com/davidpeled/accessibility-linters/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/davidpeled/accessibility-linters/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/davidpeled/accessibility-linters/blob/main/LICENSE)

The rendered layer of an accessibility gate for React and Angular component libraries. Static checks
([`eslint-plugin-a11y-gate`](https://www.npmjs.com/package/eslint-plugin-a11y-gate)) cannot see contrast, focus
or computed roles, so this CLI renders your Storybook stories in Chromium and checks them:

- **axe-core** on every story of the components a pull request changed (WCAG 2.0 to 2.2, A and AA by default).
- **Keyboard**: tabs through each story and reports focus that changes nothing on screen (WCAG 2.4.7) and
  focus that cannot leave an element (2.1.2).
- **Gate rule**: every new component must have a story, so the rendered check can see it.
- **Baseline**: existing violations are recorded in `a11y-baseline.json`; only new ones fail, so adoption
  does not stall.
- **Fix messages**: each violation names the WCAG criterion and the design system's component or prop to use.

```
✗ IconButton / Unlabeled (icon-button--unlabeled)  src/components/IconButton.stories.tsx
  button-name [critical]: Buttons must have discernible text: Element does not have inner text that is visible to screen readers
    at button
    WCAG 4.1.2 Name, Role, Value, Level A. Fix: use <IconButton> with aria-label, or give <Button> visible text.
    https://dequeuniversity.com/rules/axe/4.14/button-name

✗ 1 new accessibility violation(s) in 1 of 2 stories; 3 known in a11y-baseline.json.
```

> **Pre-1.0.** Until 1.0, a minor version may change what is reported or rename an option (the
> [changelog](https://github.com/davidpeled/accessibility-linters/blob/main/packages/storybook-gate/CHANGELOG.md)
> says so); a patch version only fixes bugs.

## Install

```sh
npm install --save-dev storybook-a11y-gate playwright
npx playwright install chromium
```

Needs Storybook 7 or later (it reads the built `index.json`), any framework: React, Angular, Vue, web
components. Component and story discovery has React and Angular defaults.

## Usage

```sh
storybook build --test                                   # or: ng run <project>:build-storybook
npx storybook-a11y-gate stories --base origin/main       # every new component has a story
npx storybook-a11y-gate render --base origin/main        # no new violations in changed components
npx storybook-a11y-gate render --all --update-baseline   # record today's violations (adoption, or after fixes)
```

| Command / option        | What it does                                                                                 |
| ----------------------- | -------------------------------------------------------------------------------------------- |
| `stories`               | Fails when a component added since the merge base with `--base` has no story                 |
| `render`                | Renders the stories of the components changed since `--base` and fails on new violations     |
| `--base <ref>`          | The branch to diff against (`origin/main`). Uncommitted and untracked files count as changed |
| `--all`                 | Every component / every story, whatever changed                                              |
| `--update-baseline`     | Write the violations of the checked stories to the baseline and pass                         |
| `--storybook-dir <dir>` | The built Storybook to serve (default `storybook-static`)                                    |
| `--url <url>`           | Check a running Storybook (`http://localhost:6006`) instead                                  |
| `--json <file>`         | Also write the new, known and fixed violations as JSON                                       |
| `--browser-path <path>` | A Chromium to use instead of Playwright's (`PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` works too)  |
| `--config <file>`       | Another config file (default `a11y-gate.config.json`)                                        |

Exit codes: 0 passed, 1 the gate failed, 2 it could not run (no Storybook build, bad config, git error).

In GitHub Actions the CLI also prints annotations on the story files and writes a table to the job summary.

### What "changed" means

A story is checked when its story file changed, or when a changed file has the same folder and name as the
story file or as a file the story imports: `Button.tsx`, `Button.module.css` and `Button.styles.ts` reach
`Button.stories.tsx`; `button.component.ts`, `.html` and `.scss` reach `button.component.stories.ts`, and
`ProductCard.stories.tsx` is checked when `ProductCard.tsx` changes. A change to an `alwaysRunOn` file
(`.storybook/**` by default; add your tokens and global styles) checks every story.

A component "has a story" when a story file shares its name (`Badge.stories.tsx` for `Badge.tsx`) or imports
it with a relative path.

### Stories with a `play` function

The checks start when the story's `play` function has finished, on the state it leaves (an open menu, a filled
form). A `play` function that throws, or takes longer than `timeout` (15 seconds by default), is reported as a
`story-error`.

## Configuration

`a11y-gate.config.json`, next to `package.json`. Every field is optional; the
[JSON schema](./schema.json) documents them (`"$schema": "./node_modules/storybook-a11y-gate/schema.json"`).

```json
{
  "framework": "react",
  "components": ["src/components/**/*.tsx"],
  "stories": ["src/**/*.stories.tsx"],
  "baseline": "a11y-baseline.json",
  "alwaysRunOn": [".storybook/**", "src/tokens/**"],
  "designSystem": {
    "button": "Button",
    "iconButton": "IconButton",
    "image": "Image",
    "textField": "TextField"
  },
  "focusRing": "the focusRing mixin from src/tokens.ts",
  "fixes": { "color-contrast": "use a text/background pair from src/tokens.ts" },
  "axe": {
    "tags": ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
    "rules": { "region": { "enabled": false } }
  },
  "skipTags": ["skip-a11y"]
}
```

`designSystem` uses the same keys as `settings.a11yGate.components` in the ESLint plugin, so static and rendered
messages name the same components. Angular projects list selectors (`"button": "acme-button"`).

## Baseline

`a11y-baseline.json` lists known violations per story id, by check and element:

```json
{
  "version": 1,
  "stories": {
    "icon-button--unlabeled": [{ "rule": "button-name", "target": "button" }]
  }
}
```

A run fails only on violations that are not listed for their story (entries count: two listed, three found
fails). Baselined violations are reported as known. When a listed violation is gone, the run says so;
`--update-baseline` rewrites the checked stories' entries (and drops deleted stories), so the file only shrinks
as people fix things. Review baseline changes in pull requests like code.

## API

```ts
import {
  loadConfig,
  parseIndex,
  storiesInScope,
  renderStories,
  compare,
} from "storybook-a11y-gate";
```

See [docs/architecture/storybook-gate.md](https://github.com/davidpeled/accessibility-linters/blob/main/docs/architecture/storybook-gate.md).
