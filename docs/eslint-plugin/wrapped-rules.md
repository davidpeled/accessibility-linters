# Wrapped rules

The `react` and `angular` presets of `eslint-plugin-a11y-gate` run the accessibility rules of
[eslint-plugin-jsx-a11y](https://github.com/jsx-eslint/eslint-plugin-jsx-a11y) and
[angular-eslint](https://github.com/angular-eslint/angular-eslint/tree/main/packages/eslint-plugin-template)
unchanged, under the `a11y-gate/` prefix, and end every message with the WCAG 2.2 success criterion and the
design-system fix:

```
img elements must have an alt prop, either with meaningful text, or an empty string for decorative images.
WCAG 1.1.1 Non-text Content, Level A. Fix: use <Image> with an alt prop (alt="" when decorative).
```

The component names come from `settings.a11yGate.components` (JSX) and `settings.a11yGate.templateComponents`
(Angular). Replace the fix of one rule with `settings.a11yGate.fixes`, keyed by the rule name without the prefix:

```js
settings: { a11yGate: { fixes: { "jsx-a11y/anchor-is-valid": "use <Link to> from @acme/ui" } } }
```

Rule options are the upstream rule's options. Severity and options in the presets follow the upstream recommended
config (jsx-a11y) or turn every listed rule on (angular-eslint, which has no accessibility preset of its own in
the plugin package). "Opt-in" rules are registered but off; turn them on with
`"a11y-gate/jsx-a11y/anchor-ambiguous-text": "error"`.

Both upstream plugins are optional peer dependencies. Install the one for your framework; the preset throws with
the install command when it is missing. Deprecated upstream rules (`accessible-emoji`, `label-has-for`,
`no-onchange`) are not wrapped. To disable a wrapped rule on one line, use its wrapped name:
`// eslint-disable-next-line a11y-gate/jsx-a11y/no-autofocus`.

Upstream rule docs: [jsx-a11y](https://github.com/jsx-eslint/eslint-plugin-jsx-a11y/tree/main/docs/rules),
[angular-eslint template](https://github.com/angular-eslint/angular-eslint/tree/main/packages/eslint-plugin-template/docs/rules).

## React: eslint-plugin-jsx-a11y

| Rule                                                     | WCAG         | In preset | Default fix                                                                        |
| -------------------------------------------------------- | ------------ | :-------: | ---------------------------------------------------------------------------------- |
| `jsx-a11y/alt-text`                                      | 1.1.1        |     ✓     | use `<Image>` with an alt prop (alt="" when decorative)                            |
| `jsx-a11y/anchor-ambiguous-text`                         | 2.4.4        |  opt-in   | give `<Link>` text that says where it goes, not "click here"                       |
| `jsx-a11y/anchor-has-content`                            | 2.4.4, 4.1.2 |     ✓     | give `<Link>` visible text, or an aria-label when it only shows an icon            |
| `jsx-a11y/anchor-is-valid`                               | 2.1.1, 2.4.4 |     ✓     | use `<Link>` with an href to navigate, or `<Button>` to run an action              |
| `jsx-a11y/aria-activedescendant-has-tabindex`            | 2.1.1        |     ✓     | use `<Select>`, or add tabIndex={0} to the element that owns aria-activedescendant |
| `jsx-a11y/aria-props`                                    | 4.1.2        |     ✓     | use a valid aria-* attribute name (see WAI-ARIA 1.2)                               |
| `jsx-a11y/aria-proptypes`                                | 4.1.2        |     ✓     | give the aria-* attribute a value of its allowed type                              |
| `jsx-a11y/aria-role`                                     | 4.1.2        |     ✓     | use a valid, non-abstract role, or the design system component (`<Button>`)        |
| `jsx-a11y/aria-unsupported-elements`                     | 4.1.2        |     ✓     | remove role and aria-* attributes from elements that do not support them           |
| `jsx-a11y/autocomplete-valid`                            | 1.3.5        |     ✓     | use `<TextField>` with a valid autoComplete token (email, name, tel ...)           |
| `jsx-a11y/click-events-have-key-events`                  | 2.1.1        |     ✓     | use `<Button>`, which handles Enter and Space, instead of a click-only element     |
| `jsx-a11y/control-has-associated-label`                  | 1.3.1, 4.1.2 |  opt-in   | use `<IconButton>` with an aria-label, or give the control visible text            |
| `jsx-a11y/heading-has-content`                           | 1.3.1, 2.4.6 |     ✓     | give `<Heading>` visible text                                                      |
| `jsx-a11y/html-has-lang`                                 | 3.1.1        |     ✓     | add a lang attribute to `<html>`                                                   |
| `jsx-a11y/iframe-has-title`                              | 4.1.2        |     ✓     | add a title prop that says what the frame shows                                    |
| `jsx-a11y/img-redundant-alt`                             | 1.1.1        |     ✓     | describe the image in `<Image>` alt without the words "image" or "picture"         |
| `jsx-a11y/interactive-supports-focus`                    | 2.1.1        |     ✓     | use `<Button>` or `<Link>`, which are focusable, instead of a role on a div        |
| `jsx-a11y/label-has-associated-control`                  | 1.3.1, 3.3.2 |     ✓     | use `<TextField>`, `<Select>` or `<Checkbox>` with a label prop                    |
| `jsx-a11y/lang`                                          | 3.1.1, 3.1.2 |  opt-in   | use a valid BCP 47 language tag in lang                                            |
| `jsx-a11y/media-has-caption`                             | 1.2.2        |     ✓     | add a `<track kind="captions">` to the media element                               |
| `jsx-a11y/mouse-events-have-key-events`                  | 2.1.1        |     ✓     | pair onMouseOver with onFocus and onMouseOut with onBlur                           |
| `jsx-a11y/no-access-key`                                 | 2.1.4        |     ✓     | remove accessKey; it clashes with assistive technology                             |
| `jsx-a11y/no-aria-hidden-on-focusable`                   | 4.1.2        |  opt-in   | remove aria-hidden from the focusable element, or make it unfocusable              |
| `jsx-a11y/no-autofocus`                                  | 2.4.3, 3.2.1 |     ✓     | remove autoFocus; `<Dialog>` moves focus when it opens                             |
| `jsx-a11y/no-distracting-elements`                       | 2.2.2        |     ✓     | remove `<marquee>`/`<blink>`; use motion people can pause                          |
| `jsx-a11y/no-interactive-element-to-noninteractive-role` | 4.1.2        |     ✓     | keep the native role of interactive elements                                       |
| `jsx-a11y/no-noninteractive-element-interactions`        | 2.1.1, 4.1.2 |     ✓     | move the handler to a `<Button>` inside the element                                |
| `jsx-a11y/no-noninteractive-element-to-interactive-role` | 4.1.2        |     ✓     | use `<Button>` or `<Link>` instead of giving a static element an interactive role  |
| `jsx-a11y/no-noninteractive-tabindex`                    | 2.4.3        |     ✓     | remove tabIndex from non-interactive elements; only controls take focus            |
| `jsx-a11y/no-redundant-roles`                            | 4.1.2        |     ✓     | remove the role; the element already has it                                        |
| `jsx-a11y/no-static-element-interactions`                | 2.1.1, 4.1.2 |     ✓     | use `<Button>` instead of a div or span with a handler                             |
| `jsx-a11y/prefer-tag-over-role`                          | 4.1.2        |  opt-in   | use the native element or `<Button>`/`<Link>` instead of the role                  |
| `jsx-a11y/role-has-required-aria-props`                  | 4.1.2        |     ✓     | add the aria-* props the role requires, or use `<Checkbox>`/`<Select>`             |
| `jsx-a11y/role-supports-aria-props`                      | 4.1.2        |     ✓     | remove the aria-* props that the element's role does not support                   |
| `jsx-a11y/scope`                                         | 1.3.1        |     ✓     | use scope only on `<th>`                                                           |
| `jsx-a11y/tabindex-no-positive`                          | 2.4.3        |     ✓     | use tabIndex 0 or -1 and order the DOM the way it should be read                   |

## Angular: @angular-eslint/eslint-plugin-template

| Rule                                    | WCAG         | In preset | Default fix                                                                         |
| --------------------------------------- | ------------ | :-------: | ----------------------------------------------------------------------------------- |
| `template/alt-text`                     | 1.1.1        |     ✓     | use `<ds-image>` or `<img>` with an alt attribute (alt="" when decorative)          |
| `template/click-events-have-key-events` | 2.1.1        |     ✓     | use `<ds-button>`, which handles Enter and Space, instead of a (click)-only element |
| `template/elements-content`             | 2.4.4, 4.1.2 |     ✓     | give `<ds-button>`, `<ds-link>` or the heading visible text or an aria-label        |
| `template/interactive-supports-focus`   | 2.1.1        |     ✓     | use `<ds-button>` or `<ds-link>`, which are focusable                               |
| `template/label-has-associated-control` | 1.3.1, 3.3.2 |     ✓     | use `<ds-text-field>`, `<ds-select>` or `<ds-checkbox>` with a label input          |
| `template/mouse-events-have-key-events` | 2.1.1        |     ✓     | pair (mouseover) with (focus) and (mouseout) with (blur)                            |
| `template/no-autofocus`                 | 2.4.3, 3.2.1 |     ✓     | remove autofocus; `<ds-dialog>` moves focus when it opens                           |
| `template/no-distracting-elements`      | 2.2.2        |     ✓     | remove `<marquee>`/`<blink>`; use motion people can pause                           |
| `template/no-positive-tabindex`         | 2.4.3        |     ✓     | use tabindex 0 or -1 and order the DOM the way it should be read                    |
| `template/role-has-required-aria`       | 4.1.2        |     ✓     | add the aria-* attributes the role requires, or use `<ds-checkbox>`/`<ds-select>`   |
| `template/table-scope`                  | 1.3.1        |     ✓     | use scope only on `<th>`                                                            |
| `template/valid-aria`                   | 4.1.2        |     ✓     | use valid aria-* attribute names and values (WAI-ARIA 1.2)                          |
