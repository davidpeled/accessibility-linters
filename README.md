# Accessibility Linters

[![CI](https://github.com/davidpeled/accessibility-linters/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/davidpeled/accessibility-linters/actions/workflows/ci.yml)
[![Security](https://github.com/davidpeled/accessibility-linters/actions/workflows/security.yml/badge.svg?branch=main)](https://github.com/davidpeled/accessibility-linters/actions/workflows/security.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Accessibility gating for UI component libraries: static lint rules for your design system, plus axe-core checks
on rendered stories. Only new violations fail, and each message gives the WCAG criterion and the fix. React and
Angular are supported today. The gate works in two layers:

- **Static**: an ESLint plugin that wraps eslint-plugin-jsx-a11y and angular-eslint's accessibility rules and adds
  rules for your design system ("`<IconButton>` requires `aria-label`", "use `<Button>`, not `<div onClick>`").
- **Rendered**: static checks miss contrast, focus order and computed roles, so a CLI renders your Storybook
  stories in Chromium and runs axe-core and keyboard checks with Playwright, on the components the PR changed.

Two gate rules keep adoption moving: **every new component must have a story** so the rendered check can see it,
and a **baseline** of existing violations means only new ones fail. Every message, static or rendered, shows the
**WCAG criterion plus the approved component or prop** to use:

```
<div> with an event handler is a hand-made control. WCAG 2.1.1 Keyboard, Level A; 4.1.2 Name, Role, Value,
Level A. Fix: use <Button>, which handles focus, keyboard and role.
```

| Package                                             | Layer    | Frameworks     | Version                                                                                                               | Changelog                                         |
| --------------------------------------------------- | -------- | -------------- | --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| [`eslint-plugin-a11y-gate`](packages/eslint-plugin) | Static   | React, Angular | [![npm](https://img.shields.io/npm/v/eslint-plugin-a11y-gate)](https://www.npmjs.com/package/eslint-plugin-a11y-gate) | [CHANGELOG](packages/eslint-plugin/CHANGELOG.md)  |
| [`storybook-a11y-gate`](packages/storybook-gate)    | Rendered | React, Angular | [![npm](https://img.shields.io/npm/v/storybook-a11y-gate)](https://www.npmjs.com/package/storybook-a11y-gate)         | [CHANGELOG](packages/storybook-gate/CHANGELOG.md) |

Both packages are **pre-1.0** (0.x). Until 1.0, a minor version may change what is reported or rename a setting,
and the changelog says so; a patch version only fixes bugs. Rule names do not change. See
[CONTRIBUTING.md](CONTRIBUTING.md#versioning).

## What it checks

| Check                                                                                          | Layer    | React | Angular | Catches                                                                  | WCAG                |
| ---------------------------------------------------------------------------------------------- | -------- | :---: | :-----: | ------------------------------------------------------------------------ | ------------------- |
| [`prefer-design-system-component`](docs/eslint-plugin/rules/prefer-design-system-component.md) | Static   |   ✓   |    ✓    | `<div onClick>`, `<a (click)>` without href, `role="button"`             | 2.1.1, 4.1.2        |
| [`require-accessible-name`](docs/eslint-plugin/rules/require-accessible-name.md)               | Static   |   ✓   |    ✓    | `<IconButton>` without `aria-label`, `<Image>` without `alt`             | 1.1.1, 3.3.2, 4.1.2 |
| [`no-focus-outline-removal`](docs/eslint-plugin/rules/no-focus-outline-removal.md)             | Static   |   ✓   |    ✓    | `style={{ outline: "none" }}`, `styles: ["button:focus { outline: 0 }"]` | 2.4.7               |
| [`jsx-a11y/*`](docs/eslint-plugin/wrapped-rules.md) (36 wrapped rules)                         | Static   |   ✓   |         | `<img>` without `alt`, `autoFocus`, `<a href="#">`, invalid ARIA         | per rule            |
| [`template/*`](docs/eslint-plugin/wrapped-rules.md) (12 wrapped rules)                         | Static   |       |    ✓    | `<img>` without `alt`, `(click)` without a key event, invalid ARIA       | per rule            |
| [axe-core](packages/storybook-gate#usage) on changed stories                                   | Rendered |   ✓   |    ✓    | Contrast, computed names and roles, target size, ARIA in the DOM         | from axe tags       |
| [`focus-visible`, `keyboard-trap`](packages/storybook-gate#usage)                              | Rendered |   ✓   |    ✓    | Focus that changes nothing on screen, focus Tab cannot move              | 2.4.7, 2.1.2        |
| [Story gate](packages/storybook-gate#what-changed-means)                                       | Gate     |   ✓   |    ✓    | A new component without a story                                          |                     |

Setup: [packages/eslint-plugin/README.md](packages/eslint-plugin/README.md#usage) and
[packages/storybook-gate/README.md](packages/storybook-gate/README.md#usage).

## AI assistant plugins

This repository is also a plugin marketplace for [Claude Code](https://code.claude.com/docs/en/discover-plugins)
and [GitHub Copilot](https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/plugins-finding-installing).
Each plugin has a skill that sets up the gate in your project (installs both layers, maps your design system's
components, records the baselines, adds the CI workflow, and sets the severity you choose; it recommends
**error**), and two agents that work with what the gate reports.

| Plugin                  | Skill                         | Agents                                      | Sets up                                                       |
| ----------------------- | ----------------------------- | ------------------------------------------- | ------------------------------------------------------------- |
| `accessibility-react`   | `setup-accessibility-react`   | `a11y-violation-fixer`, `a11y-story-writer` | `configs.react`, the Storybook gate, CI (`error` or `warn`)   |
| `accessibility-angular` | `setup-accessibility-angular` | `a11y-violation-fixer`, `a11y-story-writer` | `configs.angular`, the Storybook gate, CI (`error` or `warn`) |

- `a11y-violation-fixer` fixes reported violations with the component or prop each message names, never by
  disabling a rule or growing a baseline, and shrinks the baselines afterwards.
- `a11y-story-writer` writes the stories the story gate asks for, covering the states accessibility depends on.

**Claude Code.** Add the marketplace once, then install the plugin you need:

```sh
/plugin marketplace add davidpeled/accessibility-linters
/plugin install accessibility-react@accessibility-linters
/plugin install accessibility-angular@accessibility-linters
```

The same works from a shell with `claude plugin marketplace add ...` and `claude plugin install ...`. Then ask
"set up the accessibility gate in this project", or run the skill directly:
`/accessibility-react:setup-accessibility-react error full`.

To offer the marketplace to everyone working in a repository, add it to that repository's
`.claude/settings.json`:

```json
{
  "extraKnownMarketplaces": {
    "accessibility-linters": {
      "source": { "source": "github", "repo": "davidpeled/accessibility-linters" }
    }
  },
  "enabledPlugins": { "accessibility-react@accessibility-linters": true }
}
```

**GitHub Copilot CLI.** Copilot reads the same marketplace file:

```sh
copilot plugin marketplace add davidpeled/accessibility-linters
copilot plugin install accessibility-react@accessibility-linters
```

**GitHub Copilot in VS Code.** Run **Chat: Manage Plugin Marketplaces** from the Command Palette, choose
**Add Marketplace...** and enter `davidpeled/accessibility-linters`. Then open the chat customizations, search for
`accessibility` and install the plugin you need.

The marketplace is `.claude-plugin/marketplace.json` and the plugins are in [`plugins/`](plugins);
`npm run check:marketplace` checks that they agree.

## Requirements

- Node.js 22.18+ (the current LTS is recommended; `.nvmrc` points nvm/fnm at it)
- npm 10+ (ships with Node)
- For the Storybook gate's tests: Chromium for Playwright (`npx playwright install chromium`, or set
  `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to a Chromium you already have)

## Getting started

```sh
npm install
npx playwright install chromium
npm run check   # build, package size, format, lint, typecheck, tests + coverage
```

The repo is an [Nx](https://nx.dev) workspace: each package is an Nx project (`project.json`) with the same
targets (`format-check`, `lint`, `typecheck`, `build`, `test`, `package`, `bench`). `npx nx affected -t test`
runs only the tests a change reaches, and results are cached locally. See [CONTRIBUTING.md](CONTRIBUTING.md#nx).

## Scripts

| Command                     | What it does                                                             |
| --------------------------- | ------------------------------------------------------------------------ |
| `npm run build`             | Build both packages to `dist/`                                           |
| `npm run test`              | Run both packages' tests with coverage (Vitest; the gate's use Chromium) |
| `npm run typecheck`         | Type-check both packages                                                 |
| `npm run lint` / `lint:fix` | Lint the repo's TypeScript and scripts                                   |
| `npm run affected`          | Run the checks of every package a change reaches (Nx)                    |
| `npm run graph`             | Show the Nx project graph                                                |
| `npm run format`            | Format with Prettier                                                     |
| `npm run new-rule <name>`   | Scaffold a new ESLint rule (source, test, doc, registry)                 |
| `npm run bench`             | Benchmark the ESLint rules on generated React and Angular code           |
| `npm run audit`             | Check dependencies for known vulnerabilities (CVEs)                      |
| `npm run check:licenses`    | Check dependency licenses against the allow-lists                        |
| `npm run check:size`        | Check the npm package size budgets (after a build)                       |
| `npm run check:changelogs`  | Check every package's CHANGELOG.md against its version                   |
| `npm run check:marketplace` | Check the AI assistant plugin marketplace, its skills and agents         |
| `npm run changeset`         | Record a release note for a package change                               |
| `npm run release`           | Build and publish changed packages to npm                                |

## Layout

```
docs/
  architecture/      Design docs (eslint-plugin.md, storybook-gate.md)
  eslint-plugin/     ESLint plugin docs (rules/: one page per own rule; wrapped-rules.md)
examples/
  react/             React design system that passes every check, plus one broken file per rule
  angular/           Angular design system that passes every check, plus one broken file per rule
plugins/             Claude Code and GitHub Copilot plugins (a setup skill and two agents per framework)
packages/
  eslint-plugin/     eslint-plugin-a11y-gate: the static layer (npm workspace)
  storybook-gate/    storybook-a11y-gate: the rendered layer, story gate and baseline (npm workspace)
.changeset/          Versioning and changelogs (Changesets)
.github/workflows/   CI (Nx affected; checks on Node 22 and 24, Chromium for the gate, benchmark), Security, Release
```

New packages go in `packages/<name>` and are picked up automatically by the `workspaces` field in the root
`package.json`. Add a reference to the root `tsconfig.json` for each new TypeScript package.

## Releasing

Each package is versioned in its `package.json`, gets its changelog entries from changesets (`npm run
changeset`) and is released to npm by merging the "chore: version packages" PR. See
[CONTRIBUTING.md](CONTRIBUTING.md#release-process) for the steps and the one-time setup.

## Architecture

[docs/architecture/eslint-plugin.md](docs/architecture/eslint-plugin.md) (wrapping, fix messages, design-system
settings) and [docs/architecture/storybook-gate.md](docs/architecture/storybook-gate.md) (scoping, keyboard
checks, baseline).

## Next goals

What is planned, roughly in order. Pick an unchecked item, open an issue to say you are on it, and tick it in the
PR that finishes it.

### TODO: publish to npm

- [ ] Create the GitHub repository `davidpeled/accessibility-linters` and push `main`.
- [ ] Do the one-time setup in [CONTRIBUTING.md](CONTRIBUTING.md#one-time-setup-maintainers): workflow
      permissions, the `main` ruleset, the `npm` environment with an `NPM_TOKEN` for the first publish.
- [ ] Push to `main`; the Release workflow publishes 0.1.0 of both packages.
- [ ] Switch npm to trusted publishing and revoke the token.
- [ ] Try both layers in a fresh Vite React + Storybook app and a fresh Angular + Storybook workspace, with the
      setup skills.

### Checks

- [ ] Run Storybook `play` functions before checking, so interaction states (open menus) are covered.
- [ ] `prefer-design-system-component`: suggest fixes (autofix `<div onClick>` to `<Button onClick>` when safe).
- [ ] Rendered check of dark and high-contrast themes (Storybook globals per run).
- [ ] Reflow (1.4.10) and text spacing (1.4.12) checks at 320 CSS pixels and with WCAG text spacing applied.

### More frameworks

- [ ] Vue (`eslint-plugin-vuejs-accessibility`, wrapped the same way) and Vue Storybook defaults.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for setup, adding rules, CI and the release process.
Everyone taking part is expected to follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## Author

Created and maintained by David ([@davidpeled](https://github.com/davidpeled)). See [AUTHORS.md](AUTHORS.md)
for contributors and [NOTICE](NOTICE) for third-party acknowledgements.

## License

[MIT](LICENSE) © 2026 David
