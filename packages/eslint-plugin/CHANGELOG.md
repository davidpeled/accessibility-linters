# eslint-plugin-a11y-gate

## 0.1.1

### Patch Changes

- 89c6e9c: Raise the `@typescript-eslint/utils` dependency to `^8.76.0`.
- e283741: Raise the `@typescript-eslint/utils` dependency to `^8.77.0`.

## 0.1.0

### Minor Changes

- First release: the `recommended`, `react` and `angular` presets. `react` wraps eslint-plugin-jsx-a11y's recommended rules and `angular` wraps angular-eslint's accessibility template rules, ending every message with the WCAG 2.2 criterion and the design system's fix. Adds the design-system rules `prefer-design-system-component`, `require-accessible-name` and `no-focus-outline-removal`, configured through `settings.a11yGate`.
