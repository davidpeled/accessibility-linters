/**
 * Keyboard checks that run in the story's page: Tab through every focusable element of the story and report
 * focus that changes nothing on screen (WCAG 2.4.7) and focus that cannot leave an element (2.1.2). These
 * functions are sent to the browser with `page.evaluate`, so they only use what they are given.
 */

const ATTRIBUTE = "data-a11y-gate-focus";

const FOCUSABLE = [
  "a[href]",
  "area[href]",
  "button:not([disabled])",
  "input:not([disabled]):not([type=hidden])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "summary",
  "iframe",
  "audio[controls]",
  "video[controls]",
  "[contenteditable]:not([contenteditable=false])",
  "[tabindex]",
].join(",");

/** Style properties that can show focus, read on the element, its ::before/::after and its parent. */
const PROPERTIES = [
  "outline-style",
  "outline-width",
  "outline-color",
  "outline-offset",
  "box-shadow",
  "border-top-color",
  "border-bottom-color",
  "border-top-width",
  "background-color",
  "color",
  "text-decoration-line",
  "opacity",
];

export interface FocusSetup {
  rootSelector: string;
  attribute: string;
  focusable: string;
  properties: string[];
}

export const FOCUS_SETUP: Omit<FocusSetup, "rootSelector"> = {
  attribute: ATTRIBUTE,
  focusable: FOCUSABLE,
  properties: PROPERTIES,
};

/** CSS that makes style changes on focus immediate, so a transition does not read as "no change". */
export const NO_MOTION_CSS =
  "*,*::before,*::after{transition:none!important;animation:none!important;caret-color:transparent!important}";

/** In the page: marks the story's tabbable elements and records how each looks without focus. */
export function markFocusable(setup: FocusSetup): number {
  const root = document.querySelector(setup.rootSelector);
  if (!root) return 0;
  // A `play` function can leave focus anywhere, and Tab continues from the last focused element even after a blur.
  // Focusing the root first makes Tab start at the story's first element.
  const tabindex = root.getAttribute("tabindex");
  root.setAttribute("tabindex", "-1");
  (root as HTMLElement).focus({ preventScroll: true });
  (document.activeElement as HTMLElement | null)?.blur();
  if (tabindex === null) root.removeAttribute("tabindex");
  else root.setAttribute("tabindex", tabindex);
  const snapshot = (element: Element): string =>
    [element, "::before", "::after", "parent"]
      .map((part) => {
        const target = part === "parent" ? element.parentElement : element;
        if (!target) return "";
        const style = getComputedStyle(
          target,
          typeof part === "string" && part.startsWith("::") ? part : null,
        );
        return setup.properties.map((property) => style.getPropertyValue(property)).join("|");
      })
      .join("#");
  const elements = [...root.querySelectorAll(setup.focusable)].filter((element) => {
    const html = element as HTMLElement;
    if (html.tabIndex < 0) return false;
    if (element.getClientRects().length === 0) return false;
    return getComputedStyle(element).visibility !== "hidden";
  });
  const store: Record<string, string> = {};
  elements.forEach((element, index) => {
    element.setAttribute(setup.attribute, String(index));
    store[index] = snapshot(element);
  });
  (window as unknown as { __a11yGateFocus: Record<string, string> }).__a11yGateFocus = store;
  return elements.length;
}

export interface FocusState {
  /** The marked index of the focused element, or null when focus is outside the story. */
  index: number | null;
  /** Whether it looks different from its unfocused snapshot. */
  changed: boolean;
  /** A CSS selector for the focused element. */
  target: string;
  html: string;
  /** Whether it is inside a modal dialog, which may keep focus on purpose. */
  inModal: boolean;
}

/** In the page: where focus is now and whether it shows. */
export function readFocus(setup: FocusSetup): FocusState {
  const root = document.querySelector(setup.rootSelector);
  const element = document.activeElement;
  const none: FocusState = { index: null, changed: false, target: "", html: "", inModal: false };
  if (!root || !element || !root.contains(element)) return none;
  const index = element.getAttribute(setup.attribute);
  if (index === null) return none;
  const snapshot = [element, "::before", "::after", "parent"]
    .map((part) => {
      const target = part === "parent" ? element.parentElement : element;
      if (!target) return "";
      const style = getComputedStyle(
        target,
        typeof part === "string" && part.startsWith("::") ? part : null,
      );
      return setup.properties.map((property) => style.getPropertyValue(property)).join("|");
    })
    .join("#");
  const before = (window as unknown as { __a11yGateFocus: Record<string, string> }).__a11yGateFocus[
    index
  ];
  const path: string[] = [];
  for (let node: Element | null = element; node && node !== root; node = node.parentElement) {
    if (node.id && document.querySelectorAll(`#${CSS.escape(node.id)}`).length === 1) {
      path.unshift(`#${CSS.escape(node.id)}`);
      break;
    }
    const parent: Element | null = node.parentElement;
    const tag = node.tagName.toLowerCase();
    const siblings = parent
      ? [...parent.children].filter((child) => child.tagName === node.tagName)
      : [];
    path.unshift(siblings.length > 1 ? `${tag}:nth-of-type(${siblings.indexOf(node) + 1})` : tag);
  }
  if (!path[0]?.startsWith("#")) path.unshift(setup.rootSelector);
  return {
    index: Number(index),
    changed: before !== snapshot,
    target: path.join(" > "),
    html: element.outerHTML.slice(0, 200),
    inModal: element.closest('[aria-modal="true"], dialog[open]') !== null,
  };
}
