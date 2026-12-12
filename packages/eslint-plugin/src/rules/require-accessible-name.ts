import type { JSONSchema, TSESTree } from "@typescript-eslint/utils";
import {
  type TemplateBoundAttribute,
  type TemplateElement,
  type TemplateTextAttribute,
  hasAttribute,
} from "../utils/angular-template.js";
import { createRule, type Framework } from "../utils/create-rule.js";
import { hasSpread, jsxAttribute, jsxName, jsxStaticValue } from "../utils/jsx.js";
import { guidance } from "../utils/messages.js";
import { componentsFor, getSettings, type DesignSystemComponents } from "../utils/settings.js";

export interface NameRequirement {
  /** Props (JSX) or attributes and inputs (templates) that give the component its name. One is enough. */
  props: string[];
  /** WCAG 2.2 success criteria. */
  criteria: string[];
  /** Whether an empty value counts (`alt=""` marks a decorative image). */
  allowEmpty?: boolean;
}

type Options = [{ components?: Record<string, NameRequirement> }];
type MessageIds = "missingName";

const LABEL = ["label", "aria-label", "aria-labelledby"];

/** Requirements per design-system job, applied to the component names in `settings.a11yGate`. */
export const DEFAULT_REQUIREMENTS: Partial<Record<keyof DesignSystemComponents, NameRequirement>> =
  {
    iconButton: { props: ["aria-label", "aria-labelledby", "label"], criteria: ["1.1.1", "4.1.2"] },
    image: { props: ["alt"], criteria: ["1.1.1"], allowEmpty: true },
    textField: { props: LABEL, criteria: ["3.3.2", "4.1.2"] },
    select: { props: LABEL, criteria: ["3.3.2", "4.1.2"] },
    checkbox: { props: LABEL, criteria: ["3.3.2", "4.1.2"] },
    dialog: { props: ["title", "aria-label", "aria-labelledby"], criteria: ["4.1.2"] },
  };

const requirementSchema: JSONSchema.JSONSchema4ObjectSchema = {
  type: "object",
  properties: {
    props: { type: "array", items: { type: "string" }, minItems: 1 },
    criteria: { type: "array", items: { type: "string" } },
    allowEmpty: { type: "boolean" },
  },
  required: ["props", "criteria"],
  additionalProperties: false,
};

/** `aria-label` -> `ariaLabel`, for Angular inputs. */
const camel = (name: string): string =>
  name.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());

/** `"aria-label"`, `"alt"`: the list of props a message names. */
const list = (props: string[]): string =>
  props.length === 1
    ? props[0]!
    : `${props.slice(0, -1).join(", ")} or ${props[props.length - 1]!}`;

/** A key such as `button[mat-icon-button]`: an element with an attribute. */
function parseKey(key: string): { element: string; attribute?: string } {
  const match = /^([\w.-]*)\[([\w.-]+)\]$/.exec(key);
  return match ? { element: match[1]!, attribute: match[2]! } : { element: key };
}

export const requireAccessibleName = createRule<Options, MessageIds>({
  name: "require-accessible-name",
  meta: {
    type: "problem",
    docs: {
      description:
        "Require the props that give design-system components an accessible name, such as aria-label on <IconButton>",
      recommended: true,
      criteria: ["1.1.1", "3.3.2", "4.1.2"],
    },
    messages: {
      missingName: "<{{component}}> needs {{props}}. {{guidance}}",
    },
    schema: [
      {
        type: "object",
        properties: {
          components: {
            type: "object",
            additionalProperties: requirementSchema,
            description:
              "Component names (or Angular `element[attribute]` selectors) and the props that name them. Added to the defaults from settings.a11yGate.",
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
    const fixOverride = settings.fixes.get("require-accessible-name");

    const requirements = (framework: Framework) => {
      const components = componentsFor(settings, framework);
      const byName = new Map<string, NameRequirement>();
      for (const [job, requirement] of Object.entries(DEFAULT_REQUIREMENTS)) {
        byName.set(components[job as keyof DesignSystemComponents], requirement);
      }
      for (const [key, requirement] of Object.entries(options.components ?? {})) {
        byName.set(key, requirement);
      }
      return byName;
    };
    const jsx = requirements("react");
    const template = [...requirements("angular")].map(
      ([key, requirement]) => [parseKey(key), key, requirement] as const,
    );

    const report = (
      loc: TSESTree.SourceLocation,
      component: string,
      requirement: NameRequirement,
    ) => {
      const fix =
        fixOverride ??
        `add ${requirement.props[0]!}${requirement.allowEmpty ? ' (alt="" when decorative)' : ""}`;
      context.report({
        loc,
        messageId: "missingName",
        data: {
          component,
          props: list(requirement.props),
          guidance: guidance(requirement.criteria, fix),
        },
      });
    };

    return {
      JSXOpeningElement(node: TSESTree.JSXOpeningElement) {
        const name = jsxName(node.name);
        const requirement = jsx.get(name);
        if (!requirement || hasSpread(node)) return;
        const named = requirement.props.some((prop) => {
          const attribute = jsxAttribute(node, prop);
          if (!attribute) return false;
          const value = jsxStaticValue(attribute);
          if (value === undefined || value === false) return false;
          return requirement.allowEmpty === true || value !== "";
        });
        if (!named) report(node.loc, name, requirement);
      },
      Element(node: TemplateElement) {
        const name = (node.name ?? node.tagName ?? "").toLowerCase();
        for (const [{ element, attribute }, key, requirement] of template) {
          if (element !== "" && element.toLowerCase() !== name) continue;
          if (attribute && !hasAttribute(node, attribute)) continue;
          if (!templateNamed(node.attributes, node.inputs, requirement)) {
            report(node.loc, attribute ? key : name, requirement);
          }
          return;
        }
      },
    };
  },
});

function templateNamed(
  attributes: TemplateTextAttribute[],
  inputs: TemplateBoundAttribute[],
  requirement: NameRequirement,
): boolean {
  return requirement.props.some(
    (prop) =>
      attributes.some(
        (attribute) =>
          attribute.name === prop && (requirement.allowEmpty === true || attribute.value !== ""),
      ) || inputs.some((input) => input.name === prop || input.name === camel(prop)),
  );
}
