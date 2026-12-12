import type { JSONSchema, TSESTree } from "@typescript-eslint/utils";
import {
  type TemplateBoundAttribute,
  type TemplateElementWithOutputs,
  type TemplateTextAttribute,
  boundExpression,
  templateString,
} from "../utils/angular-template.js";
import { createRule, type Framework } from "../utils/create-rule.js";
import { isNativeElement, jsxAttribute, jsxName, jsxStaticValue } from "../utils/jsx.js";
import { guidance } from "../utils/messages.js";
import { componentsFor, getSettings, tag, type DesignSystemComponents } from "../utils/settings.js";

export interface Replacement {
  /** Native elements this applies to; `"*"` is every native element. */
  elements: string[];
  /**
   * When an element is reported: `"interactive"` when it has a click, key, mouse or pointer handler,
   * `"role"` when its `role` is one of `roles`, `"always"` whenever it is used.
   */
  when: "interactive" | "role" | "always";
  /** For `when: "role"`: the roles to report. */
  roles?: string[];
  /** Not reported when the element has one of these attributes (`href` on `<a>`). */
  unless?: string[];
  /** A key of `settings.a11yGate.components` (`button`, `link` ...) or a component name. */
  use: keyof DesignSystemComponents | (string & {});
  /** WCAG 2.2 success criteria. */
  criteria: string[];
}

type Options = [{ replacements?: Replacement[]; extraReplacements?: Replacement[] }];
type MessageIds = "preferComponent";

const KEYBOARD = ["2.1.1", "4.1.2"];

export const DEFAULT_REPLACEMENTS: Replacement[] = [
  {
    elements: ["div", "span", "li", "td", "p", "img", "section", "article", "header", "footer"],
    when: "interactive",
    use: "button",
    criteria: KEYBOARD,
  },
  {
    elements: ["a"],
    when: "interactive",
    unless: ["href", "routerLink"],
    use: "button",
    criteria: KEYBOARD,
  },
  { elements: ["*"], when: "role", roles: ["button"], use: "button", criteria: KEYBOARD },
  { elements: ["*"], when: "role", roles: ["link"], use: "link", criteria: KEYBOARD },
  {
    elements: ["*"],
    when: "role",
    roles: ["checkbox", "switch"],
    use: "checkbox",
    criteria: KEYBOARD,
  },
  {
    elements: ["*"],
    when: "role",
    roles: ["dialog", "alertdialog"],
    use: "dialog",
    criteria: ["2.1.2", "2.4.3", "4.1.2"],
  },
];

/** Handlers that make an element interactive. JSX names; templates use the lowercase event (`click`). */
const HANDLERS = [
  "onClick",
  "onMouseDown",
  "onMouseUp",
  "onKeyDown",
  "onKeyUp",
  "onKeyPress",
  "onPointerDown",
  "onPointerUp",
  "onTouchStart",
  "onTouchEnd",
];
const EVENTS = new Set(HANDLERS.map((handler) => handler.slice(2).toLowerCase()));

const replacementSchema: JSONSchema.JSONSchema4ObjectSchema = {
  type: "object",
  properties: {
    elements: { type: "array", items: { type: "string" }, minItems: 1 },
    when: { type: "string", enum: ["interactive", "role", "always"] },
    roles: { type: "array", items: { type: "string" } },
    unless: { type: "array", items: { type: "string" } },
    use: { type: "string" },
    criteria: { type: "array", items: { type: "string" } },
  },
  required: ["elements", "when", "use", "criteria"],
  additionalProperties: false,
};

interface Facts {
  name: string;
  role: string | null;
  interactive: boolean;
  has: (attribute: string) => boolean;
}

function matches(replacement: Replacement, facts: Facts): string | null {
  const { elements, when, roles = [], unless = [] } = replacement;
  if (!elements.includes("*") && !elements.includes(facts.name)) return null;
  if (unless.some((attribute) => facts.has(attribute))) return null;
  if (when === "always") return "";
  if (when === "interactive") return facts.interactive ? " with an event handler" : null;
  return facts.role !== null && roles.includes(facts.role) ? ` with role="${facts.role}"` : null;
}

export const preferDesignSystemComponent = createRule<Options, MessageIds>({
  name: "prefer-design-system-component",
  meta: {
    type: "problem",
    docs: {
      description:
        "Use the design system's accessible components instead of native elements made interactive by hand",
      recommended: true,
      criteria: ["2.1.1", "4.1.2"],
    },
    messages: {
      preferComponent: "<{{element}}>{{condition}} is a hand-made control. {{guidance}}",
    },
    schema: [
      {
        type: "object",
        properties: {
          replacements: {
            type: "array",
            items: replacementSchema,
            description:
              "Native elements to report and the component to use instead. Replaces the defaults.",
          },
          extraReplacements: {
            type: "array",
            items: replacementSchema,
            description: "Replacements added to the defaults.",
          },
        },
        additionalProperties: false,
      },
    ],
    defaultOptions: [{}],
  },
  defaultOptions: [{}],
  create(context, [options]) {
    const settings = getSettings(context);
    const replacements = [
      ...(options.replacements ?? DEFAULT_REPLACEMENTS),
      ...(options.extraReplacements ?? []),
    ];
    const fixOverride = settings.fixes.get("prefer-design-system-component");

    const check = (facts: Facts, framework: Framework, loc: TSESTree.SourceLocation) => {
      for (const replacement of replacements) {
        const condition = matches(replacement, facts);
        if (condition === null) continue;
        const components = componentsFor(settings, framework);
        const component =
          replacement.use in components
            ? components[replacement.use as keyof DesignSystemComponents]
            : replacement.use;
        const fix = fixOverride ?? `use ${tag(component)}, which handles focus, keyboard and role`;
        context.report({
          loc,
          messageId: "preferComponent",
          data: { element: facts.name, condition, guidance: guidance(replacement.criteria, fix) },
        });
        return;
      }
    };

    return {
      JSXOpeningElement(node: TSESTree.JSXOpeningElement) {
        const name = jsxName(node.name);
        if (!isNativeElement(name)) return;
        const roleAttribute = jsxAttribute(node, "role");
        const role = roleAttribute ? jsxStaticValue(roleAttribute) : null;
        check(
          {
            name,
            role: typeof role === "string" ? role : null,
            interactive: HANDLERS.some((handler) => jsxAttribute(node, handler) !== undefined),
            has: (attribute) => jsxAttribute(node, attribute) !== undefined,
          },
          "react",
          node.loc,
        );
      },
      Element(node: TemplateElementWithOutputs) {
        const name = node.name ?? "";
        if (name.includes("-") || name.startsWith(":")) return;
        const role = templateRole(node.attributes, node.inputs);
        check(
          {
            name,
            role,
            interactive: node.outputs.some((output) => EVENTS.has(output.name.split(".")[0]!)),
            has: (attribute) =>
              node.attributes.some((a) => a.name === attribute) ||
              node.inputs.some((input) => input.name === attribute),
          },
          "angular",
          node.loc,
        );
      },
    };
  },
});

/** `role="button"`, or `[attr.role]="'button'"`. */
function templateRole(
  attributes: TemplateTextAttribute[],
  inputs: TemplateBoundAttribute[],
): string | null {
  const text = attributes.find((attribute) => attribute.name === "role");
  if (text) return text.value;
  const bound = inputs.find((input) => input.name === "role");
  return bound ? templateString(boundExpression(bound)) : null;
}
