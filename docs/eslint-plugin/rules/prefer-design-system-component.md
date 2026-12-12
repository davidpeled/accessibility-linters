# a11y-gate/prefer-design-system-component

Use the design system's accessible components instead of native elements made interactive by hand.

**React and Angular.** In every preset. WCAG 2.1.1 Keyboard, 4.1.2 Name, Role, Value (and 2.1.2, 2.4.3 for
dialogs).

## Rule details

A `<div onClick>` works with a mouse and nothing else: it cannot be focused with Tab, Enter and Space do nothing,
and a screen reader announces it as plain text. Adding `role="button"`, `tabIndex` and a key handler by hand
fixes some of that, differently in every place. The design system's `<Button>` already does all of it, so the
fix is to use it. Each report names the WCAG criteria and the component to use:

```
<div> with an event handler is a hand-made control. WCAG 2.1.1 Keyboard, Level A; 4.1.2 Name, Role, Value,
Level A. Fix: use <Button>, which handles focus, keyboard and role.
```

By default the rule reports:

| Native element                                                       | Reported when                               | Use        |
| -------------------------------------------------------------------- | ------------------------------------------- | ---------- |
| `div`, `span`, `li`, `td`, `p`, `img`, `section`, `article`, headers | it has a click, key, mouse or touch handler | `button`   |
| `a`                                                                  | it has a handler and no `href`/`routerLink` | `button`   |
| any                                                                  | `role="button"`                             | `button`   |
| any                                                                  | `role="link"`                               | `link`     |
| any                                                                  | `role="checkbox"` or `role="switch"`        | `checkbox` |
| any                                                                  | `role="dialog"` or `role="alertdialog"`     | `dialog`   |

The "Use" column is a key of `settings.a11yGate.components` (JSX, default `Button`, `Link`, `Checkbox`,
`Dialog`) and `settings.a11yGate.templateComponents` (Angular, default `ds-button`, `ds-link` ...). Components
(`<Button>`, `<ds-button>`) are never reported; only native elements are.

Examples of **incorrect** code:

```tsx
<div onClick={open}>Open</div>
<a onClick={go}>Go</a>
<span role="button" tabIndex={0} onClick={go} onKeyDown={key}>Go</span>
```

```html
<div (click)="open()">Open</div>
<li role="link">Docs</li>
```

Examples of **correct** code:

```tsx
<Button onClick={open}>Open</Button>
<a href="/cart" onClick={track}>Cart</a>
```

```html
<ds-button (click)="open()">Open</ds-button> <a routerLink="/cart">Cart</a>
```

## Options

```js
"a11y-gate/prefer-design-system-component": ["error", {
  // Replaces the defaults above.
  replacements: [{ elements: ["div"], when: "interactive", use: "button", criteria: ["2.1.1", "4.1.2"] }],
  // Added to the defaults.
  extraReplacements: [{ elements: ["select"], when: "always", use: "select", criteria: ["4.1.2"] }],
}]
```

Each replacement has `elements` (`"*"` is every native element), `when` (`"interactive"`, `"role"` with
`roles`, or `"always"`), optional `unless` (attributes that exempt the element), `use` (a key of the settings
components, or a component name) and `criteria` (WCAG ids for the message). Replace the fix text with
`settings.a11yGate.fixes["prefer-design-system-component"]`.
