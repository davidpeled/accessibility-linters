# Contributing

Thanks for helping. By taking part you agree to follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## Setup

Node.js 22.18+ and npm 10+.

```sh
npm install
npx playwright install chromium   # the Storybook gate's tests render stories in Chromium
npm run check   # build, package size, format, lint (zero warnings), typecheck, tests + coverage
```

If you already have a Chromium, set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to it instead of installing one.

## Nx

The repo is an [Nx](https://nx.dev) workspace. Each package is an Nx project with a `project.json`, and the root
`project.json` (project `workspace`) holds the repo-wide checks:

| Target         | `workspace`             | `eslint-plugin`                      | `storybook-gate`                               |
| -------------- | ----------------------- | ------------------------------------ | ---------------------------------------------- |
| `format-check` | Prettier, whole repo    |                                      |                                                |
| `lint`         | ESLint on `scripts/`    | ESLint (zero warnings)               | ESLint (zero warnings)                         |
| `typecheck`    |                         | `tsc`                                | `tsc`                                          |
| `build`        |                         | `tsc` to `dist/`                     | `tsc` to `dist/`                               |
| `test`         |                         | Vitest + coverage, lints `examples/` | Vitest + coverage, Chromium, reads `examples/` |
| `package`      |                         | npm pack size budget                 | npm pack size budget                           |
| `bench`        |                         | rule benchmark                       |                                                |
| `changelogs`   | `check-changelogs.mjs`  |                                      |                                                |
| `marketplace`  | `check-marketplace.mjs` |                                      |                                                |

```sh
npx nx run eslint-plugin:test                    # one target of one package
npx nx run-many -t lint test -p eslint-plugin    # several targets
npm run affected                                 # every check a change (vs main) reaches
npx nx affected -t test --base=HEAD~1            # against another base
npx nx run eslint-plugin:bench --budget 5        # extra arguments go to the command
npx nx graph                                     # the project graph in a browser
```

`nx affected` works per task: each target lists its `inputs` in `project.json` (its own sources, plus the
examples and doc pages its tests read; the gate's tests also read the ESLint plugin's WCAG table and settings,
to keep the copies in sync). A change to `nx.json` or `.github/workflows/ci.yml` runs everything.
Results are cached in `.nx/` (not committed). A new target that reads files outside its package must list them
in its `inputs`, or `nx affected` will skip it when only those files change.

## Adding a rule

```sh
npm run new-rule <kebab-case-name>
```

This creates the rule, its test and its doc page, and registers the rule. Fill in all three, add the rule to
the table in `packages/eslint-plugin/README.md` (and to the summary table in the root README), and make sure
`npm run check` passes.

- **Which framework.** Leave `meta.docs.frameworks` out for a rule that applies to React and Angular (it listens
  to JSX and template nodes); set `["react"]` or `["angular"]` otherwise. The presets are built from it.
- **WCAG and fix.** Set `meta.docs.criteria` to the WCAG 2.2 success criteria the rule protects, and end the
  message with `{{guidance}}`, built by `guidance(criteria, fix)` from `src/utils/messages.ts`. The fix names a
  design-system component from `settings.a11yGate` (`componentsFor(settings, framework)`) and is replaced by
  `settings.a11yGate.fixes[<rule>]` when set.
- **Tests.** Use `createRuleTester()` for TypeScript and JSX (cases default to `file.tsx`) and
  `createTemplateRuleTester()` for Angular templates, both from `tests/setup-rule-tester.ts`.
- **Templates.** Template rules listen to the node types of `@angular-eslint/template-parser` (`Element`,
  `TextAttribute`, `BoundAttribute`, `BoundEvent` ...). `src/utils/angular-template.ts` types the shapes the rules
  read; report with `loc`, not `node`.
- **Examples.** Every rule needs a file that breaks it in `examples/react/design-system-violations/src/` (if it
  applies to React) and in `examples/angular/design-system-violations/src/` (if it applies to Angular), starting
  with `// expect: a11y-gate/<rule>` (or `<!-- expect: a11y-gate/<rule> -->` in a template). The examples test
  fails until they exist. Both design systems must keep passing every rule.

### Wrapping another upstream rule

The wrapped rules come from `src/wrapped/guidance.ts`: a rule is wrapped when it has an entry there and exists
in the installed upstream version. Add the entry (WCAG criteria and a fix that names a design-system component),
then add its row to `docs/eslint-plugin/wrapped-rules.md`; `tests/plugin.test.ts` fails until the row exists.

### Changing the rendered checks

Axe rules come from axe-core; the gate adds a fix per rule in `packages/storybook-gate/src/fixes.ts`. A new
check needs a story in `tests/fixtures/storybook-static/` (both `index.json` and `iframe.html`) that fails it and
one that passes, and a test in `tests/render.test.ts`. The WCAG table in `src/wcag.ts` is a copy of the ESLint
plugin's: change both.

## Pull requests

1. Branch from `main`.
2. Add a changeset describing the user-facing change: `npm run changeset`
   (pick the package and `patch`, `minor` or `major`). For changes that need no release,
   use `npx changeset add --empty`.
3. Open a PR. CI (`.github/workflows/ci.yml`) must pass. Its `Workspace` job checks formatting, the changelogs,
   the plugin marketplace and that a changeset is present, then asks `nx affected` which packages the change
   reaches; only their jobs run, and only the affected tasks within them ([Nx](#nx)). Both packages' checks run
   on Node 22 and 24 (the Storybook gate's job installs Chromium first), and the rule benchmark fails above 5 ms
   of rule time per 1,000 lines. Run
   `npm run bench` locally when you add or change a rule. The Security workflow
   (`.github/workflows/security.yml`, see [SECURITY.md](SECURITY.md)) runs on every PR too.
4. Review: [@davidpeled](https://github.com/davidpeled) is the code owner for the whole repo
   (`.github/CODEOWNERS`) and is requested for review automatically. The `main` ruleset requires
   that approval (1 approval, from a code owner, after the last push) and every required check.

## Versioning

Every package follows [Semantic Versioning](https://semver.org/) and is versioned on its own. Both packages
start at **0.1.0** and stay **pre-1.0** while the rules, checks and settings settle:

| Change                                                                          | Before 1.0 | From 1.0 |
| ------------------------------------------------------------------------------- | ---------- | -------- |
| A rule or check reports more or different code, a setting is renamed or removed | minor      | major    |
| A new rule, check, setting or default component (opt-in or safe)                | minor      | minor    |
| A bug fix, a false positive removed, a doc fix                                  | patch      | patch    |

A breaking change before 1.0 starts its changelog line with **Breaking:** and says how to migrate. Rule names are
stable: a removed rule's name is never reused for something else.

### Changelogs

Each package has a `CHANGELOG.md` in the same shape: `# <package name>`, then one `## x.y.z` per release,
newest first, each with `### Major Changes`, `### Minor Changes` or `### Patch Changes` and one bullet per
change. `npm run check:changelogs` (part of `npm run check`) fails when a changelog is out of shape or its
newest version is not the package's version.

Do not edit the packages' changelogs by hand. Add a changeset (`npm run changeset`); the version PR writes
the entry.

A PR that changes what a package publishes needs that changeset; CI's `Check changelog entries` step
(`scripts/check-changelog-entries.mjs`) fails without it. What a package publishes is the `published` input in
its `project.json`: its sources, `package.json`, README, LICENSE and NOTICE. Tests, docs, examples, benchmarks and
lock files never need one. For a change that ships but changes nothing for users (a README typo, a refactor), add
the `no-changelog` label to the PR instead. The release bot's version PR and Dependabot's PRs are exempt.

## Release process

Releases are automated with [Changesets](https://github.com/changesets/changesets) and the
`Release` workflow (`.github/workflows/release.yml`):

1. PRs with changesets merge to `main`.
2. The workflow opens (or updates) a **"chore: version packages"** PR that bumps versions and
   writes `CHANGELOG.md` entries.
3. Merging that PR runs the workflow again, which publishes the new versions to npm with
   provenance and pushes git tags.

The first release is different: 0.1.0 is already the version in both `package.json` files and has its changelog
entry, and neither is on npm yet, so the first push to `main` after the setup below publishes both.

### One-time setup (maintainers)

1. **Create the repo** at `github.com/davidpeled/accessibility-linters` and push `main`
   (npm provenance checks that `repository.url` in each package's `package.json` matches).
2. **Workflow permissions**: Settings > Actions > General > Workflow permissions >
   "Read and write permissions" and "Allow GitHub Actions to create and approve pull requests".
3. **Protect `main`** (Settings > Rules > Rulesets, target `main`):
   - Require a pull request before merging with 1 approval, "Require review from Code Owners" and
     approval of the most recent push; dismiss stale approvals, require conversation resolution.
   - Bypass list: the Admin role, "For pull requests only". GitHub does not let authors approve
     their own PRs, so this lets the single maintainer merge their own PRs; direct pushes to `main`
     stay blocked for everyone.
   - Require status checks to pass, with branches up to date: `PR checks` (CI; it fails when
     any CI job fails), `npm audit`, `Dependency review`, `CodeQL (javascript-typescript)`, `CodeQL (actions)`.
   - Block force pushes and deletions. Optionally require linear history.

   Or apply it with the GitHub CLI: `gh api -X POST repos/davidpeled/accessibility-linters/rulesets --input .github/rulesets/main.json`.

4. **First npm publish** (the package does not exist on npm yet, and trusted publishing can only
   be configured for an existing package):
   - Create a granular npm access token with read and write access to packages and "bypass 2FA"
     enabled, and save it as the `NPM_TOKEN` secret of the `npm` environment
     (Settings > Environments > npm, created on the first Release run, or create it yourself).
   - Push to `main` (or re-run the Release workflow). It publishes `eslint-plugin-a11y-gate@0.1.0` and
     `storybook-a11y-gate@0.1.0` with provenance.
5. **Switch to trusted publishing** (no long-lived token): on npmjs.com, open each package >
   Settings > Trusted publishing > GitHub Actions, with owner `davidpeled`, repository
   `accessibility-linters`, workflow `release.yml`, environment `npm`. Then delete the
   `NPM_TOKEN` secret and revoke the token. Optionally set "Require two-factor authentication and
   disallow tokens" in the package's publishing access.
6. **Optional, recommended**: add a `RELEASE_PR_TOKEN` secret (fine-grained PAT or GitHub App
   token with contents and pull-requests write on this repo). PRs opened with the default
   `GITHUB_TOKEN` do not trigger workflows, so without it the version PR has no CI runs and the
   required checks never report; you would have to push an empty commit to that branch yourself.

### Manual release (fallback)

```sh
npm run version-packages   # apply changesets, bump versions, write changelogs
git commit -am "chore: version packages"
npm login
npm run release            # build and publish, then `git push --follow-tags`
```
