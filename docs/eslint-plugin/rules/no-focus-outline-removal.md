# a11y-gate/no-focus-outline-removal

Disallow removing the focus outline (`outline: none`) without the design system's focus style.

**React and Angular.** In every preset. WCAG 2.4.7 Focus Visible.

## Rule details

Keyboard users see where they are only through the focus indicator. `outline: none` without a replacement makes
the page unusable for them, and no static check of the markup notices. The rule reports:

- React inline styles: `style={{ outline: "none" }}`, `outline: 0`, `outlineStyle: "none"`, `outlineWidth: 0`.
- CSS-in-JS tagged templates (`css`, `styled.x`, `styled(X)`, `keyframes`, `createGlobalStyle`, `injectGlobal`)
  whose CSS contains `outline: none` or `outline: 0`, unless the same CSS contains `:focus-visible` or
  `box-shadow` (a replacement focus style).
- Angular `@Component({ styles })` with the same CSS, `style="outline: none"`, `[style.outline]="'none'"`,
  `[ngStyle]="{ outline: 'none' }"` and `[style]="{ 'outline-style': 'none' }"`.

The rendered check in `storybook-a11y-gate` also tabs through every story and reports focused elements with no
visible change, which catches what this rule cannot see (stylesheets, class names).

Examples of **incorrect** code:

```tsx
<button style={{ outline: "none" }} />;
const Plain = styled.button`
  outline: none;
`;
```

```html
<button style="outline: none"></button>
```

Examples of **correct** code:

```tsx
const Ring = styled.button`
  outline: none;
  &:focus-visible {
    box-shadow: 0 0 0 2px var(--focus-ring);
  }
`;
```

## Options

```js
"a11y-gate/no-focus-outline-removal": ["error", {
  tags: ["css", "styled", "tw"],             // CSS-in-JS tags to read; replaces the defaults
  allowWith: [":focus-visible", "focusRing"], // text that shows a replacement focus style; replaces the defaults
}]
```

Name your focus style in messages with `settings.a11yGate.focusRing` (default "the design system's focus ring (its
:focus-visible style)"), or replace the fix text with `settings.a11yGate.fixes["no-focus-outline-removal"]`.
