# storybook-a11y-gate

## 0.1.0

### Minor Changes

- First release: the `storybook-a11y-gate` CLI. `stories` fails when a new component has no story; `render` renders the Storybook stories of the components a change reaches in Chromium, runs axe-core and keyboard focus checks, and fails only on violations missing from `a11y-baseline.json` (`--update-baseline` records them). Messages name the WCAG 2.2 criterion and the design system's fix; GitHub Actions get annotations and a job summary.
