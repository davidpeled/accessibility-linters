# Storybook gate: design

`storybook-a11y-gate` is the rendered layer of the accessibility gate. It checks what only exists in the browser:
contrast, computed roles and names, focus visibility and keyboard traps, on the Storybook stories of the
components a pull request changed.

## Flow

```
git diff (merge base..working tree) ──► changed files ──► stories in scope ──► Chromium (Playwright)
                                       └► added files ──► story gate                │
                                                                                     ▼
                         a11y-baseline.json ◄── compare ◄── axe-core + keyboard checks per story
                                                   │
                                     new violations fail; known ones are reported
```

- `src/git.ts`: changed and added files since the merge base with `--base`, relative to the config folder,
  including uncommitted and untracked files so a local run matches CI.
- `src/components.ts`: the key that ties a component's files to its stories (folder plus name without
  extensions or part suffixes: `.component`, `.module`, `.styles`, `.html`, `.scss` ...), relative imports of a
  story file, and what counts as a component.
- `src/story-gate.ts`: the gate rule. A new component passes when a story file shares its key or imports it.
- `src/stories.ts`: reads Storybook's `index.json` and selects the stories a change reaches.
- `src/render.ts`: serves the static build (`src/server.ts`), opens each story's `iframe.html?id=...`, waits for
  `#storybook-root` to render and the story's `play` function to finish (or for Storybook's error screen), runs axe-core through `@axe-core/playwright`, and
  runs the keyboard checks from `src/focus.ts`.
- `src/baseline.ts`: compares findings with the baseline and rewrites it.
- `src/report.ts`: console report, GitHub annotations and job summary.

## Decisions

- **Storybook as the render harness.** Stories already show every state of a component, are maintained by the
  team, and build to a static site any CI can serve. Requiring a story per new component (the gate rule) makes
  the rendered check see new work by construction, and gives reviewers something to look at.
- **Only the stories a change reaches.** A pull request that touches `Button.tsx` checks the Button stories and
  the stories that import Button, not the whole library. That keeps the job fast and puts each failure next to the
  code that caused it. `alwaysRunOn` (Storybook config, tokens, global styles) and `--all` check everything.
- **Keys, not a module graph.** Matching by folder and name plus the story's direct relative imports is fast,
  needs no bundler, and works the same for React and Angular file layouts. A component used deep inside another
  component's story is not traced through every level; its own stories are what the gate requires.
- **Baseline by story, rule and element.** Fingerprints are `(story id, axe rule id, CSS target)`, with counts.
  Story ids are stable in Storybook, and axe's targets are short selectors. A story that is renamed loses its
  entries (they are dropped from the baseline on the next update) and must pass again, which is the point.
- **The baseline only shrinks by itself.** `--update-baseline` rewrites the entries of the checked stories; a
  run reports fixed entries so people remove them. Adding entries is an explicit, reviewable change.
- **Keyboard checks next to axe.** axe-core cannot see whether focus is visible or whether Tab can leave a
  component. The gate marks every tabbable element, records its look unfocused (element, `::before`, `::after` and
  parent), presses Tab, and compares; transitions are switched off so a fading ring is not missed. Focus that does
  not move, or cycles inside the story without a modal dialog, is a keyboard trap.
- **Check a story once it is finished.** Storybook runs `play` right after the first render, and it can move focus,
  so checking earlier gives a random result. The gate reads the render phase from Storybook's preview object
  (`__STORYBOOK_PREVIEW__.currentRender.phase`) and waits for the last one: `completed` up to Storybook 8.0,
  `finished` later. A `play` function that throws or outlasts `timeout` is a `story-error`. Before the first Tab the
  gate moves focus to the story's root, so every element is reached wherever `play` left focus.
- **Fix messages from the design system.** Each axe rule and keyboard check has a default fix that names the
  component or prop (`src/fixes.ts`), built from `designSystem` in the config, which uses the same keys as the
  ESLint plugin's settings. `fixes` overrides any of them. The WCAG criteria come from axe's tags.
- **Playwright is a peer dependency** so projects that already use it keep one version and one browser download.

## Limits

- A story is checked in one state: the one its `play` function leaves, or the initial render without one. Write a
  story per state (menu closed, menu open).
- The keyboard check covers Tab order inside the story, not focus order across a page.
- axe-core finds about a third to a half of WCAG issues automatically; manual testing with a screen reader is
  still needed for the rest.

## Testing

`tests/fixtures/storybook-static/` is a stand-in for a built Storybook: an `index.json` and an `iframe.html` that
renders known-good and known-bad markup per story id. `tests/render.test.ts` runs the real axe-core and keyboard
checks on it in Chromium; `tests/cli.test.ts` runs the CLI end to end against temporary git repositories (new
violations, baseline update, fixed entries, story gate, annotations). The story gate and scoping tests use the
React and Angular examples in `examples/`.
