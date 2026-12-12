# ESLint plugin: design

`eslint-plugin-a11y-gate` is the static layer of the accessibility gate. It catches what can be seen in the
source of a React or Angular component library: missing names and alt text, hand-made controls, invalid ARIA,
removed focus outlines. What only shows up in the browser (contrast, computed roles, focus order) is the
rendered layer's job ([storybook-gate.md](storybook-gate.md)).

## Decisions

- **Wrap the upstream plugins, do not fork them.** eslint-plugin-jsx-a11y and angular-eslint's template rules are
  maintained, widely used and know ARIA far better than a new plugin would. `src/wrapped/` loads them at runtime
  (optional peer dependencies) and registers each rule under `a11y-gate/jsx-a11y/<rule>` or
  `a11y-gate/template/<rule>`. The upstream rule runs unchanged; the wrapper gives it a context whose `report`
  appends the guidance, and whose `getSourceCode()`, `getFilename()` ... are put back, because ESLint 10 removed
  them and jsx-a11y 6 still calls some.
- **Every message names the WCAG criterion and the fix.** People act on a message when it says why (the
  criterion, with its level) and what to use instead (the design system's component or prop). The guidance for
  each wrapped rule is in `src/wrapped/guidance.ts`; own rules build it with `guidance(criteria, fix)` from
  `src/utils/messages.ts`. The criteria table (`src/utils/wcag.ts`) is WCAG 2.2, and storybook-a11y-gate has a
  copy that its tests keep identical.
- **Design-system components are settings, not hard-coded names.** `settings.a11yGate.components` (JSX) and
  `templateComponents` (Angular selectors) name the component for each job: button, link, icon button, image,
  text field, select, checkbox, heading, dialog. Rules check them and messages name them, so one setting
  changes both. `settings.a11yGate.fixes` replaces the fix text of any rule, own or wrapped.
- **One preset per framework, one preset entry.** `configs.react` is `recommended` plus the wrapped jsx-a11y
  rules (with jsx-a11y's recommended options); `configs.angular` is `recommended` plus the wrapped template rules.
  Own rules listen to JSX and template node types alike, and the wrapped template rules return no listeners on
  files that the template parser did not parse, so neither preset needs a `files` split.
- **A missing upstream fails loudly.** The `react` and `angular` presets are getters: using one without its
  upstream plugin installed throws with the install command, instead of silently checking less. `recommended`
  needs neither.
- **"Use the component" beats "fix the ARIA".** `prefer-design-system-component` reports a native element made
  interactive by hand (a handler on a `div`, `role="button"`, an `<a>` without `href`) even when it is technically
  accessible, because the design system's component already gets focus, keyboard and role right in one place.
  Components (`<Button>`, `<ds-button>`) are never reported.
- **Names are checked on components, not elements.** jsx-a11y checks `<img alt>` and `<button>` text but cannot
  know `<IconButton>` renders an icon-only button. `require-accessible-name` checks the props that name each
  job's component, accepts expressions, `aria-labelledby` and Angular bindings, and skips JSX spreads it cannot
  see into.
- **Focus outlines are checked where the source shows them.** `no-focus-outline-removal` reads inline styles,
  CSS-in-JS templates and Angular component styles, and accepts CSS that also sets `:focus-visible` or a
  `box-shadow` (a replacement). Stylesheets and class names are the rendered layer's keyboard check.
- **Baselines use ESLint's own bulk suppressions.** ESLint 9.24+ records existing violations in
  `eslint-suppressions.json` (`--suppress-all`) and fails only on new ones; the plugin does not reinvent that.
- **Everything is configurable** through rule options and `settings.a11yGate`.

## How the rules work

- `prefer-design-system-component` visits `JSXOpeningElement` and template `Element` nodes and matches them
  against a list of replacements (elements, condition, component job, criteria).
- `require-accessible-name` maps the configured component names to their name props, then visits the same nodes.
- `no-focus-outline-removal` visits `style` objects, tagged templates, `@Component({ styles })`, and template
  `TextAttribute`/`BoundAttribute` nodes.
- Wrapped rules: see `src/wrapped/wrap-rule.ts`. Reports with a `messageId` are resolved against the upstream
  `meta.messages` and interpolated the way ESLint does, then the guidance is appended.

No rule needs type information, and no rule reads files.

## Limits

- A JSX element with a spread (`<IconButton {...props} />`) is not checked for a name.
- Styles in `.css`/`.scss` files are not read; the rendered keyboard check covers them.
- Wrapped rules keep their upstream false positives and negatives; report those upstream.

## Performance

Own rules cost about 1 to 2 ms per 1,000 lines (see `packages/eslint-plugin/bench/BASELINE.md`); CI fails above 5
ms. Wrapped rules cost what the upstream rules cost.

## Testing

Each own rule has a RuleTester suite with valid and invalid cases for TSX and Angular templates.
`tests/wrapped.test.ts` lints real code through the wrapped jsx-a11y and angular-eslint rules and checks the
messages, the shims and the error for a missing upstream. `tests/plugin.test.ts` checks every rule has docs, a
test (own) or a row in `wrapped-rules.md` (wrapped), and known WCAG criteria. `tests/examples.test.ts` lints the
React and Angular design systems (no problems) and their violation files (exactly the expected rules, each message
with a criterion and a fix).
