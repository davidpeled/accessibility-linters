## What and why

<!-- What does this PR change, and why? Link the issue if there is one. -->

## Checklist

- [ ] `npm run check` passes locally
- [ ] Changeset added (`npm run changeset`, or `npx changeset add --empty` if nothing ships)
- [ ] Or nothing users would notice ships: `no-changelog` label (CI requires one of these when a package's published files change)
- [ ] New or changed rule: tests (valid and invalid, TSX and, if it reads templates, Angular), doc page, README rules table, WCAG criteria in `meta.docs.criteria` and in the message
- [ ] New or changed rule: a violation file in `examples/react/design-system-violations/` and/or `examples/angular/design-system-violations/`, and both design systems still pass
- [ ] New or changed rule: `npm run bench` re-run and compared with `packages/eslint-plugin/bench/BASELINE.md`
- [ ] New or changed wrapped rule: guidance in `src/wrapped/guidance.ts` and a row in `docs/eslint-plugin/wrapped-rules.md`
- [ ] Rendered checks: a fixture story in `packages/storybook-gate/tests/fixtures/storybook-static/` that fails and one that passes
- [ ] Defaults (components, fixes, globs, axe tags) stay overridable through options, `settings.a11yGate` or `a11y-gate.config.json`
- [ ] Setup skills (`plugins/accessibility-*/skills/*/SKILL.md`) and agents updated, plugin versions bumped, if install steps, presets, settings or rule names changed
