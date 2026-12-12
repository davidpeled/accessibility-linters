import type { TSESLint } from "@typescript-eslint/utils";
import type { Framework } from "./create-rule.js";

/**
 * What a design system offers for each job. The rules name these components in their fix messages
 * (`use <Button>`), and `prefer-design-system-component` and `require-accessible-name` check them.
 */
export interface DesignSystemComponents {
  /** Replaces clickable `<div>`/`<span>` and hand-rolled `role="button"`. */
  button: string;
  /** Replaces `<a>` without `href` and click-only navigation. */
  link: string;
  /** A button that shows only an icon, so it needs an accessible name prop. */
  iconButton: string;
  /** An image; needs `alt` (empty when decorative). */
  image: string;
  /** A labelled text input. */
  textField: string;
  /** A labelled select or combobox. */
  select: string;
  /** A labelled checkbox. */
  checkbox: string;
  /** A heading with a level. */
  heading: string;
  /** A modal dialog that traps and restores focus. */
  dialog: string;
}

/**
 * Shared, plugin-wide settings, read from `settings.a11yGate` in the user's ESLint config:
 *
 * ```js
 * export default [{ settings: { a11yGate: { components: { button: "AcmeButton" } } } }];
 * ```
 *
 * Every field is optional; anything left out keeps the default.
 */
export interface A11yGateSettings {
  /** Design-system components used from JSX (React). */
  components?: Partial<DesignSystemComponents>;
  /** Design-system component selectors used from Angular templates. */
  templateComponents?: Partial<DesignSystemComponents>;
  /** How the design system shows keyboard focus, named in focus messages. */
  focusRing?: string;
  /**
   * Fix text per rule, replacing the default. Keys are rule names without the `a11y-gate/` prefix, such as
   * `"prefer-design-system-component"` or `"jsx-a11y/alt-text"`.
   */
  fixes?: Record<string, string>;
}

export interface ResolvedSettings {
  components: DesignSystemComponents;
  templateComponents: DesignSystemComponents;
  focusRing: string;
  fixes: Map<string, string>;
}

export const DEFAULT_COMPONENTS: DesignSystemComponents = {
  button: "Button",
  link: "Link",
  iconButton: "IconButton",
  image: "Image",
  textField: "TextField",
  select: "Select",
  checkbox: "Checkbox",
  heading: "Heading",
  dialog: "Dialog",
};

export const DEFAULT_TEMPLATE_COMPONENTS: DesignSystemComponents = {
  button: "ds-button",
  link: "ds-link",
  iconButton: "ds-icon-button",
  image: "ds-image",
  textField: "ds-text-field",
  select: "ds-select",
  checkbox: "ds-checkbox",
  heading: "ds-heading",
  dialog: "ds-dialog",
};

export const DEFAULT_FOCUS_RING = "the design system's focus ring (its :focus-visible style)";

const cache = new WeakMap<object, ResolvedSettings>();
const EMPTY = {};

/** `settings.a11yGate` merged with the defaults, resolved once per settings object. */
export function getSettings(
  context: Readonly<TSESLint.RuleContext<string, readonly unknown[]>>,
): ResolvedSettings {
  const raw = context.settings["a11yGate"];
  const settings: A11yGateSettings = typeof raw === "object" && raw !== null ? raw : EMPTY;
  let resolved = cache.get(settings);
  if (!resolved) {
    resolved = {
      components: { ...DEFAULT_COMPONENTS, ...settings.components },
      templateComponents: { ...DEFAULT_TEMPLATE_COMPONENTS, ...settings.templateComponents },
      focusRing: settings.focusRing ?? DEFAULT_FOCUS_RING,
      fixes: new Map(Object.entries(settings.fixes ?? {})),
    };
    cache.set(settings, resolved);
  }
  return resolved;
}

/** The components for the syntax being linted. */
export function componentsFor(settings: ResolvedSettings, framework: Framework) {
  return framework === "angular" ? settings.templateComponents : settings.components;
}

/** `<Button>` or `<ds-button>`. */
export const tag = (name: string): string => `<${name}>`;
