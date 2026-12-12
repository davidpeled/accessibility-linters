import { tag, type DesignSystemComponents } from "../utils/settings.js";

/** What a wrapped rule protects and how to fix it with the design system. */
export interface WrappedGuidance {
  /** WCAG 2.2 success criteria. */
  criteria: string[];
  /** The fix, naming the approved component or prop. Gets the components for the syntax being linted. */
  fix: (components: DesignSystemComponents) => string;
}

const g = (criteria: string[], fix: WrappedGuidance["fix"]): WrappedGuidance => ({ criteria, fix });

/**
 * eslint-plugin-jsx-a11y rules this plugin wraps. Deprecated upstream rules (`accessible-emoji`, `label-has-for`,
 * `no-onchange`) are left out. Rules missing from the installed jsx-a11y version are skipped.
 */
export const JSX_A11Y_GUIDANCE: Record<string, WrappedGuidance> = {
  "alt-text": g(["1.1.1"], (c) => `use ${tag(c.image)} with an alt prop (alt="" when decorative)`),
  "anchor-ambiguous-text": g(
    ["2.4.4"],
    (c) => `give ${tag(c.link)} text that says where it goes, not "click here"`,
  ),
  "anchor-has-content": g(
    ["2.4.4", "4.1.2"],
    (c) => `give ${tag(c.link)} visible text, or an aria-label when it only shows an icon`,
  ),
  "anchor-is-valid": g(
    ["2.1.1", "2.4.4"],
    (c) => `use ${tag(c.link)} with an href to navigate, or ${tag(c.button)} to run an action`,
  ),
  "aria-activedescendant-has-tabindex": g(
    ["2.1.1"],
    (c) =>
      `use ${tag(c.select)}, or add tabIndex={0} to the element that owns aria-activedescendant`,
  ),
  "aria-props": g(["4.1.2"], () => "use a valid aria-* attribute name (see WAI-ARIA 1.2)"),
  "aria-proptypes": g(["4.1.2"], () => "give the aria-* attribute a value of its allowed type"),
  "aria-role": g(
    ["4.1.2"],
    (c) => `use a valid, non-abstract role, or the design system component (${tag(c.button)})`,
  ),
  "aria-unsupported-elements": g(
    ["4.1.2"],
    () => "remove role and aria-* attributes from elements that do not support them",
  ),
  "autocomplete-valid": g(
    ["1.3.5"],
    (c) => `use ${tag(c.textField)} with a valid autoComplete token (email, name, tel ...)`,
  ),
  "click-events-have-key-events": g(
    ["2.1.1"],
    (c) => `use ${tag(c.button)}, which handles Enter and Space, instead of a click-only element`,
  ),
  "control-has-associated-label": g(
    ["1.3.1", "4.1.2"],
    (c) => `use ${tag(c.iconButton)} with an aria-label, or give the control visible text`,
  ),
  "heading-has-content": g(["1.3.1", "2.4.6"], (c) => `give ${tag(c.heading)} visible text`),
  "html-has-lang": g(["3.1.1"], () => "add a lang attribute to <html>"),
  "iframe-has-title": g(["4.1.2"], () => "add a title prop that says what the frame shows"),
  "img-redundant-alt": g(
    ["1.1.1"],
    (c) => `describe the image in ${tag(c.image)} alt without the words "image" or "picture"`,
  ),
  "interactive-supports-focus": g(
    ["2.1.1"],
    (c) =>
      `use ${tag(c.button)} or ${tag(c.link)}, which are focusable, instead of a role on a div`,
  ),
  "label-has-associated-control": g(
    ["1.3.1", "3.3.2"],
    (c) => `use ${tag(c.textField)}, ${tag(c.select)} or ${tag(c.checkbox)} with a label prop`,
  ),
  lang: g(["3.1.1", "3.1.2"], () => "use a valid BCP 47 language tag in lang"),
  "media-has-caption": g(["1.2.2"], () => 'add a <track kind="captions"> to the media element'),
  "mouse-events-have-key-events": g(
    ["2.1.1"],
    () => "pair onMouseOver with onFocus and onMouseOut with onBlur",
  ),
  "no-access-key": g(["2.1.4"], () => "remove accessKey; it clashes with assistive technology"),
  "no-aria-hidden-on-focusable": g(
    ["4.1.2"],
    () => "remove aria-hidden from the focusable element, or make it unfocusable",
  ),
  "no-autofocus": g(
    ["2.4.3", "3.2.1"],
    (c) => `remove autoFocus; ${tag(c.dialog)} moves focus when it opens`,
  ),
  "no-distracting-elements": g(
    ["2.2.2"],
    () => "remove <marquee>/<blink>; use motion people can pause",
  ),
  "no-interactive-element-to-noninteractive-role": g(
    ["4.1.2"],
    () => "keep the native role of interactive elements",
  ),
  "no-noninteractive-element-interactions": g(
    ["2.1.1", "4.1.2"],
    (c) => `move the handler to a ${tag(c.button)} inside the element`,
  ),
  "no-noninteractive-element-to-interactive-role": g(
    ["4.1.2"],
    (c) =>
      `use ${tag(c.button)} or ${tag(c.link)} instead of giving a static element an interactive role`,
  ),
  "no-noninteractive-tabindex": g(
    ["2.4.3"],
    () => "remove tabIndex from non-interactive elements; only controls take focus",
  ),
  "no-redundant-roles": g(["4.1.2"], () => "remove the role; the element already has it"),
  "no-static-element-interactions": g(
    ["2.1.1", "4.1.2"],
    (c) => `use ${tag(c.button)} instead of a div or span with a handler`,
  ),
  "prefer-tag-over-role": g(
    ["4.1.2"],
    (c) => `use the native element or ${tag(c.button)}/${tag(c.link)} instead of the role`,
  ),
  "role-has-required-aria-props": g(
    ["4.1.2"],
    (c) => `add the aria-* props the role requires, or use ${tag(c.checkbox)}/${tag(c.select)}`,
  ),
  "role-supports-aria-props": g(
    ["4.1.2"],
    () => "remove the aria-* props that the element's role does not support",
  ),
  scope: g(["1.3.1"], () => "use scope only on <th>"),
  "tabindex-no-positive": g(
    ["2.4.3"],
    () => "use tabIndex 0 or -1 and order the DOM the way it should be read",
  ),
};

/** angular-eslint template rules this plugin wraps: the `[Accessibility]` ones plus `no-positive-tabindex`. */
export const ANGULAR_TEMPLATE_GUIDANCE: Record<string, WrappedGuidance> = {
  "alt-text": g(
    ["1.1.1"],
    (c) => `use ${tag(c.image)} or <img> with an alt attribute (alt="" when decorative)`,
  ),
  "click-events-have-key-events": g(
    ["2.1.1"],
    (c) => `use ${tag(c.button)}, which handles Enter and Space, instead of a (click)-only element`,
  ),
  "elements-content": g(
    ["2.4.4", "4.1.2"],
    (c) => `give ${tag(c.button)}, ${tag(c.link)} or the heading visible text or an aria-label`,
  ),
  "interactive-supports-focus": g(
    ["2.1.1"],
    (c) => `use ${tag(c.button)} or ${tag(c.link)}, which are focusable`,
  ),
  "label-has-associated-control": g(
    ["1.3.1", "3.3.2"],
    (c) => `use ${tag(c.textField)}, ${tag(c.select)} or ${tag(c.checkbox)} with a label input`,
  ),
  "mouse-events-have-key-events": g(
    ["2.1.1"],
    () => "pair (mouseover) with (focus) and (mouseout) with (blur)",
  ),
  "no-autofocus": g(
    ["2.4.3", "3.2.1"],
    (c) => `remove autofocus; ${tag(c.dialog)} moves focus when it opens`,
  ),
  "no-distracting-elements": g(
    ["2.2.2"],
    () => "remove <marquee>/<blink>; use motion people can pause",
  ),
  "no-positive-tabindex": g(
    ["2.4.3"],
    () => "use tabindex 0 or -1 and order the DOM the way it should be read",
  ),
  "role-has-required-aria": g(
    ["4.1.2"],
    (c) =>
      `add the aria-* attributes the role requires, or use ${tag(c.checkbox)}/${tag(c.select)}`,
  ),
  "table-scope": g(["1.3.1"], () => "use scope only on <th>"),
  "valid-aria": g(["4.1.2"], () => "use valid aria-* attribute names and values (WAI-ARIA 1.2)"),
};
