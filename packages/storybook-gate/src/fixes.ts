import type { DesignSystemComponents } from "./config.js";

const t = (name: string) => `<${name}>`;

/**
 * The fix for each axe-core rule and keyboard check, naming the design system's component or prop. Rules without
 * an entry fall back to their axe help page. Replace any entry with `fixes` in `a11y-gate.config.json`.
 */
export function defaultFixes(c: DesignSystemComponents, focusRing: string): Record<string, string> {
  const named =
    "give it an accessible name: aria-label, or aria-labelledby pointing at visible text";
  const aria = `remove hand-written ARIA and use the component that sets it (${t(c.button)}, ${t(c.checkbox)}, ${t(c.select)})`;
  return {
    "color-contrast":
      "use a text and background pair from the design tokens that reaches 4.5:1 (3:1 for large text)",
    "color-contrast-enhanced":
      "use a text and background pair from the design tokens that reaches 7:1",
    "link-in-text-block": `use the inline variant of ${t(c.link)}, which is underlined, not only colored`,
    "button-name": `use ${t(c.iconButton)} with aria-label, or give ${t(c.button)} visible text`,
    "link-name": `give ${t(c.link)} text, or aria-label when it only shows an icon`,
    "image-alt": `use ${t(c.image)} with alt (alt="" when decorative)`,
    "input-image-alt": "add alt text that says what the image button does",
    "role-img-alt": `use ${t(c.image)} with alt, or aria-label on the role="img" element`,
    "svg-img-alt": 'add a <title> or aria-label to the svg, or aria-hidden="true" if decorative',
    "object-alt": "add text inside the <object> that describes it",
    label: `use ${t(c.textField)}, ${t(c.select)} or ${t(c.checkbox)} with a label prop`,
    "select-name": `use ${t(c.select)} with a label prop`,
    "label-title-only": `use ${t(c.textField)} with a visible label, not only a title`,
    "aria-input-field-name": `use ${t(c.textField)} or ${t(c.select)} with a label prop`,
    "aria-toggle-field-name": `use ${t(c.checkbox)} with a label prop`,
    "aria-command-name": `use ${t(c.button)} with text, or ${t(c.iconButton)} with aria-label`,
    "aria-dialog-name": `use ${t(c.dialog)} with a title`,
    "aria-meter-name": named,
    "aria-progressbar-name": named,
    "aria-tooltip-name": named,
    "aria-treeitem-name": named,
    "frame-title": "add a title that says what the frame shows",
    "aria-allowed-attr": aria,
    "aria-allowed-role": aria,
    "aria-required-attr": aria,
    "aria-required-children": aria,
    "aria-required-parent": aria,
    "aria-roles": aria,
    "aria-valid-attr": aria,
    "aria-valid-attr-value": aria,
    "aria-prohibited-attr": aria,
    "aria-hidden-focus":
      "remove aria-hidden from focusable content, or make it unfocusable (inert)",
    "aria-hidden-body": "remove aria-hidden from <body>",
    "nested-interactive": `do not put controls inside ${t(c.button)} or ${t(c.link)}; place them side by side`,
    "scrollable-region-focusable": 'give the scrollable region tabindex="0" and an accessible name',
    "target-size": `use the ${t(c.button)} and ${t(c.iconButton)} sizes, at least 24 by 24 CSS pixels`,
    "autocomplete-valid": `use ${t(c.textField)} with a valid autocomplete token (email, name, tel ...)`,
    "avoid-inline-spacing": "do not set letter, word or line spacing with !important inline styles",
    list: "use <ul> or <ol> with only <li> children",
    listitem: "put <li> inside <ul> or <ol>",
    "definition-list": "use <dl> with only <dt>/<dd> groups",
    dlitem: "put <dt> and <dd> inside <dl>",
    "td-headers-attr": "point headers at <th> cells of the same table",
    "th-has-data-cells": "remove the header or give it data cells",
    "duplicate-id-aria":
      "give elements referenced by aria-labelledby or aria-describedby unique ids (useId())",
    "video-caption": 'add a <track kind="captions"> to the video',
    blink: "remove <blink>",
    marquee: "remove <marquee>",
    "meta-refresh": 'do not refresh or redirect with <meta http-equiv="refresh">',
    "server-side-image-map": "use links, not a server-side image map",
    "focus-visible": `use ${focusRing}; do not remove the outline without a replacement`,
    "keyboard-trap": `let Tab leave the component; for modal content use ${t(c.dialog)}, which manages focus`,
    "story-error": "fix the error the story throws; a story that does not render cannot be checked",
  };
}
