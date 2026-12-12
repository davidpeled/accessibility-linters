# a11y-gate/require-accessible-name

Require the props that give design-system components an accessible name, such as `aria-label` on
`<IconButton>`.

**React and Angular.** In every preset. WCAG 1.1.1 Non-text Content, 3.3.2 Labels or Instructions, 4.1.2 Name,
Role, Value.

## Rule details

jsx-a11y and angular-eslint check native elements: `<img>` without `alt`, `<button>` without text. They cannot
know that your `<IconButton>` renders a `<button>` with only an icon inside, so it needs `aria-label`, or that
`<TextField>` needs `label`. This rule checks the design system's components by job:

| Job (settings key) | JSX default  | Angular default  | Needs one of                             | WCAG         |
| ------------------ | ------------ | ---------------- | ---------------------------------------- | ------------ |
| `iconButton`       | `IconButton` | `ds-icon-button` | `aria-label`, `aria-labelledby`, `label` | 1.1.1, 4.1.2 |
| `image`            | `Image`      | `ds-image`       | `alt` (`alt=""` is fine: decorative)     | 1.1.1        |
| `textField`        | `TextField`  | `ds-text-field`  | `label`, `aria-label`, `aria-labelledby` | 3.3.2, 4.1.2 |
| `select`           | `Select`     | `ds-select`      | `label`, `aria-label`, `aria-labelledby` | 3.3.2, 4.1.2 |
| `checkbox`         | `Checkbox`   | `ds-checkbox`    | `label`, `aria-label`, `aria-labelledby` | 3.3.2, 4.1.2 |
| `dialog`           | `Dialog`     | `ds-dialog`      | `title`, `aria-label`, `aria-labelledby` | 4.1.2        |

Rename components with `settings.a11yGate.components` and `settings.a11yGate.templateComponents`. In Angular a
prop matches a static attribute (`aria-label="Close"`), a bound attribute (`[attr.aria-label]`) or an input
(`[ariaLabel]`, `[label]`). An empty value, `{undefined}` or `{false}` does not count, except `alt=""`. A JSX
element with a spread (`{...props}`) is skipped, because the name may come from it.

Examples of **incorrect** code:

```tsx
<IconButton icon="close" onClick={close} />
<Image src={product.photo} />
```

```html
<ds-icon-button icon="close" (click)="close()"></ds-icon-button>
```

Examples of **correct** code:

```tsx
<IconButton icon="close" aria-label={t("dialog.close")} onClick={close} />
<Image src={divider} alt="" />
```

```html
<ds-icon-button icon="close" [attr.aria-label]="'dialog.close' | translate"></ds-icon-button>
```

## Options

```js
"a11y-gate/require-accessible-name": ["error", {
  components: {
    Avatar: { props: ["alt", "name"], criteria: ["1.1.1"] },
    // Angular: an element with an attribute, such as Angular Material's icon buttons.
    "button[mat-icon-button]": { props: ["aria-label"], criteria: ["4.1.2"] },
  },
}]
```

`components` adds to or replaces the defaults by component name. `allowEmpty: true` lets an empty value count.
Replace the fix text with `settings.a11yGate.fixes["require-accessible-name"]`.
