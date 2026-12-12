# Accessibility Linters

Monorepo of packages that gate React and Angular component libraries on accessibility, in a static and a rendered
layer.

- `packages/eslint-plugin`: `eslint-plugin-a11y-gate`, ESLint flat-config plugin (TypeScript, ESM, npm workspace)
  with `recommended`, `react` and `angular` presets. Wraps eslint-plugin-jsx-a11y and angular-eslint's
  accessibility template rules and adds design-system rules; every message ends with the WCAG criterion and the
  fix. Design and decisions: `docs/architecture/eslint-plugin.md`.
- `packages/storybook-gate`: `storybook-a11y-gate`, a CLI and library (TypeScript, ESM, npm workspace) that renders
  the Storybook stories of changed components in Chromium (Playwright), runs axe-core and keyboard checks, requires
  a story for every new component, and fails only on violations missing from the baseline. Design:
  `docs/architecture/storybook-gate.md`.

The repo is an Nx workspace: every package has a `project.json` with the same target names (`format-check`,
`lint`, `typecheck`, `build`, `test`, `package`, `bench`), and the root `project.json` (project `workspace`)
holds the repo-wide checks. `npm run affected` runs every check a change reaches; `npx nx run <project>:<target>`
runs one. See CONTRIBUTING.md#nx.

Read the design doc before changing a rule's or a check's behavior.

## Layout

| Path                                                               | What                                                                                                                                        |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/eslint-plugin/src/rules/`                                | One file per own rule, registered in `src/rules/index.ts`                                                                                   |
| `packages/eslint-plugin/src/wrapped/`                              | Wrapping of jsx-a11y and angular-eslint rules; `guidance.ts` holds each one's WCAG and fix                                                  |
| `packages/eslint-plugin/src/configs/presets.ts`                    | Preset rule lists, built from each rule's `meta.docs.recommended` and `frameworks`                                                          |
| `packages/eslint-plugin/src/utils/settings.ts`                     | `settings.a11yGate`: design-system components, template selectors, focus ring, fix overrides                                                |
| `packages/eslint-plugin/src/utils/messages.ts`, `wcag.ts`          | The guidance line (`WCAG ... Fix: ...`) and the WCAG 2.2 table                                                                              |
| `packages/eslint-plugin/src/utils/angular-template.ts`             | Types for the `@angular-eslint/template-parser` nodes the rules read                                                                        |
| `packages/eslint-plugin/tests/`                                    | RuleTester suites per rule, wrapped-rule tests, plugin and examples tests                                                                   |
| `packages/eslint-plugin/bench/`                                    | Rule benchmark and its baseline                                                                                                             |
| `packages/storybook-gate/src/`                                     | CLI (`cli.ts`), scoping (`git.ts`, `components.ts`, `stories.ts`), checks (`render.ts`, `focus.ts`), `baseline.ts`, `fixes.ts`, `report.ts` |
| `packages/storybook-gate/tests/fixtures/storybook-static/`         | A stand-in for a built Storybook with good and bad stories, rendered in Chromium by the tests                                               |
| `packages/storybook-gate/schema.json`                              | JSON schema of `a11y-gate.config.json`                                                                                                      |
| `docs/eslint-plugin/rules/`, `docs/eslint-plugin/wrapped-rules.md` | One doc page per own rule; the table of wrapped rules                                                                                       |
| `docs/architecture/`                                               | Design docs                                                                                                                                 |
| `examples/react/design-system/`, `examples/angular/design-system/` | Example component libraries with stories that must pass every rule (test fixtures)                                                          |
| `examples/*/design-system-violations/`                             | One file per rule that breaks it, headed `// expect: a11y-gate/<rule>` (or `<!-- … -->`)                                                    |
| `scripts/`                                                         | Repo-level gates: licenses, package size, changelogs, marketplace, CI affected-job selection                                                |
| `nx.json`, `project.json`, `packages/*/project.json`               | Nx workspace: targets, their inputs (what `nx affected` diffs) and caching                                                                  |
| `.claude-plugin/marketplace.json`, `plugins/`                      | Claude Code and Copilot plugin marketplace: one setup skill and two agents per framework                                                    |

## Rules when editing this repo

- `npm run check` must pass before you finish: build, package size, changelogs, marketplace, format, lint (zero
  warnings), typecheck, tests with coverage thresholds. The Storybook gate's tests need Chromium
  (`npx playwright install chromium`, or `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`).
- Add rules with `npm run new-rule <kebab-name>`, then fill in the rule, its tests (valid and invalid cases; TSX
  and, for template rules, Angular) and its doc, and add it to the rules table in `packages/eslint-plugin/README.md`
  and the summary table in the root `README.md`.
- Every message names the WCAG criterion and the fix: own rules set `meta.docs.criteria` and end their message with
  `{{guidance}}` from `guidance(criteria, fix)`; wrapped rules get theirs from `src/wrapped/guidance.ts`. The fix
  names the design-system component from `settings.a11yGate`, never a hard-coded name.
- Set `meta.docs.frameworks` only for a rule that applies to one framework; the presets are derived from it.
- Each new rule needs a violation file in the `design-system-violations/src/` of every framework it applies to (the
  examples test checks every own rule is covered), and both design systems must keep passing.
- A newly wrapped upstream rule needs an entry in `src/wrapped/guidance.ts` and a row in
  `docs/eslint-plugin/wrapped-rules.md`.
- Template rules type nodes with `src/utils/angular-template.ts` and report with `loc` (template nodes are not
  ESTree nodes). `{{ }}` cannot appear in a rule message except as a placeholder: ESLint reads it as one.
- Every default (components, selectors, replacements, name props, CSS-in-JS tags, globs, axe tags, fixes) must
  stay overridable through rule options, `settings.a11yGate` or `a11y-gate.config.json`.
- ESLint rules do no I/O. Only `storybook-a11y-gate` reads files, runs `git` (with `execFileSync`, never a shell)
  and starts a browser.
- The WCAG table and default component names exist twice (`packages/eslint-plugin/src/utils/wcag.ts` and
  `settings.ts`, `packages/storybook-gate/src/wcag.ts` and `config.ts`); change both, `tests/wcag.test.ts` checks.
- A new rendered check needs a failing and a passing story in `tests/fixtures/storybook-static/`.
- Re-run `npm run bench` after adding or changing a rule and compare with `packages/eslint-plugin/bench/BASELINE.md`.
- Add a changeset (`npm run changeset`) for any user-facing package change; CI fails a PR that changes a package's
  `published` files (project.json) without one. The packages are pre-1.0; the version policy is in
  CONTRIBUTING.md#versioning.
- Do not lower coverage thresholds, the package size budgets or the benchmark budget to get a change through;
  raise them only with a stated reason.
- TypeScript is pinned to 6.0.x because typescript-eslint does not support TypeScript 7 yet.
- eslint-plugin-jsx-a11y 6.10 declares ESLint up to 9 as its peer; the root `package.json` overrides that for
  ESLint 10, and the wrapper shims the context methods ESLint 10 removed. Keep both until jsx-a11y supports 10.
- The examples are not built or type-checked (React, Angular, Storybook and the design system are not installed);
  they are linted by `packages/eslint-plugin/tests/examples.test.ts`, read by the Storybook gate's tests, and
  ignored by the repo's own ESLint config.
- Keep the author fields, LICENSE and NOTICE in sync. Author: David (https://github.com/davidpeled).
- Keep secrets out of this repo.
- A target that reads files outside its package (examples, docs, the other package) lists them in its `inputs`
  in `project.json`, or `nx affected` skips it when only those files change.

## CI

- `ci.yml`: the `Workspace` job (format, changelogs, marketplace, changeset present, a changelog entry for every
  package whose `published` files change unless the PR has the `no-changelog` label) runs
  `scripts/ci-affected.mjs`, which asks `nx affected` which package jobs the change reaches; those jobs run only
  their affected Nx tasks through `.github/actions/nx`: the ESLint plugin on Node 22 and 24, the Storybook gate on
  Node 22 and 24 (with `playwright: "true"`, which installs Chromium), and the rule benchmark. A change to
  `nx.json` or `ci.yml` runs everything. The `PR checks` job aggregates them for branch protection
  (`.github/rulesets/main.json`); a skipped job passes.
- `security.yml`: npm audit, signatures, license check, dependency review, CodeQL, OSV. See SECURITY.md.
- `release.yml`: Changesets version PR, then npm publish of `eslint-plugin-a11y-gate` and `storybook-a11y-gate`
  with provenance (trusted publishing, `npm` environment). See CONTRIBUTING.md.

## Rules when editing the AI assistant plugins

- `.claude-plugin/marketplace.json` lists every folder in `plugins/`; each plugin's `.claude-plugin/plugin.json`
  repeats its entry's `name`, `version` and `description`. Agents live in `plugins/<plugin>/agents/<name>.md` with
  `name` and `description` frontmatter. `npm run check:marketplace` checks this, and `claude plugin validate .`
  checks the schema.
- A skill tells users how to install and configure the packages, and the agents rely on the messages and commands
  they print, so when install steps, presets, settings, config fields, CLI options or rule names change, update
  `plugins/accessibility-*/skills/*/SKILL.md` and `plugins/accessibility-*/agents/*.md` in the same PR, and bump
  the plugin's version in both files.
