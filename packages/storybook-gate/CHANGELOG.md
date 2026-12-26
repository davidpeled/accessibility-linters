# storybook-a11y-gate

## 0.2.0

### Minor Changes

- 6092c62: Wait for a story's `play` function to finish before checking it. Tab was pressed while `play` could still move focus, so the keyboard result was random. Stories are now checked in the state `play` leaves, Tab always starts at the story's first element, and a `play` function that throws or does not finish within `timeout` is reported as a `story-error`.

## 0.1.0

### Minor Changes

- First release: the `storybook-a11y-gate` CLI. `stories` fails when a new component has no story; `render` renders the Storybook stories of the components a change reaches in Chromium, runs axe-core and keyboard focus checks, and fails only on violations missing from `a11y-baseline.json` (`--update-baseline` records them). Messages name the WCAG 2.2 criterion and the design system's fix; GitHub Actions get annotations and a job summary.
