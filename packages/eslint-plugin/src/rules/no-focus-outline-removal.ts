import { AST_NODE_TYPES, type TSESTree } from "@typescript-eslint/utils";
import {
  type TemplateBoundAttribute,
  type TemplateLiteralMap,
  type TemplateTextAttribute,
  boundExpression,
  templateString,
} from "../utils/angular-template.js";
import { createRule } from "../utils/create-rule.js";
import { guidance } from "../utils/messages.js";
import { getSettings } from "../utils/settings.js";

type Options = [{ tags?: string[]; allowWith?: string[] }];
type MessageIds = "outlineRemoved";

const CRITERIA = ["2.4.7"];

/** Style properties that hide the focus outline when set to `none` or zero. */
const PROPERTIES = new Set([
  "outline",
  "outlineStyle",
  "outlineWidth",
  "outline-style",
  "outline-width",
]);

/** `none`, `0`, `0px`, `none !important`, `0 solid`. */
const REMOVES = /^\s*(none|0(px|em|rem)?)(\s|!|$)/i;

/** `outline: none` inside CSS text. */
const CSS_REMOVAL =
  /(^|[\s;{])outline(-style|-width)?\s*:\s*(none|0(px|em|rem)?)\s*(!important)?\s*(;|}|$)/im;

/** Default tag functions of CSS-in-JS libraries: styled-components, Emotion, Lit, goober. */
export const DEFAULT_TAGS = ["css", "styled", "keyframes", "createGlobalStyle", "injectGlobal"];

/** CSS that puts a visible focus style back. When the same block of CSS has one, removal is fine. */
export const DEFAULT_ALLOW_WITH = [":focus-visible", "box-shadow"];

const removes = (value: unknown): boolean =>
  value === 0 || (typeof value === "string" && REMOVES.test(value));

/** The tag name of `css`, `styled.button`, `styled(Button)`, `styled.button.attrs(...)`. */
function tagName(tag: TSESTree.Expression): string | null {
  switch (tag.type) {
    case AST_NODE_TYPES.Identifier:
      return tag.name;
    case AST_NODE_TYPES.MemberExpression:
      return tagName(tag.object);
    case AST_NODE_TYPES.CallExpression:
      return tagName(tag.callee);
    default:
      return null;
  }
}

function propertyName(property: TSESTree.Property): string | null {
  if (property.key.type === AST_NODE_TYPES.Identifier) return property.key.name;
  if (property.key.type === AST_NODE_TYPES.Literal && typeof property.key.value === "string") {
    return property.key.value;
  }
  return null;
}

export const noFocusOutlineRemoval = createRule<Options, MessageIds>({
  name: "no-focus-outline-removal",
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow removing the focus outline (outline: none) without the design system's focus style",
      recommended: true,
      criteria: CRITERIA,
    },
    messages: {
      outlineRemoved: "This removes the keyboard focus outline. {{guidance}}",
    },
    schema: [
      {
        type: "object",
        properties: {
          tags: {
            type: "array",
            items: { type: "string" },
            description: "CSS-in-JS tag functions whose CSS is checked. Replaces the defaults.",
          },
          allowWith: {
            type: "array",
            items: { type: "string" },
            description:
              "Text that, when the same CSS contains it, shows a replacement focus style. Replaces the defaults.",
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
    const tags = new Set(options.tags ?? DEFAULT_TAGS);
    const allowWith = options.allowWith ?? DEFAULT_ALLOW_WITH;
    const message = {
      messageId: "outlineRemoved" as const,
      data: {
        guidance: guidance(
          CRITERIA,
          settings.fixes.get("no-focus-outline-removal") ??
            `keep the outline, or use ${settings.focusRing}`,
        ),
      },
    };
    const report = (loc: TSESTree.SourceLocation) => context.report({ loc, ...message });
    const cssRemoves = (css: string) =>
      CSS_REMOVAL.test(css) && !allowWith.some((text) => css.includes(text));

    /** `{ outline: "none" }`: inline style objects (React `style`, Angular `[ngStyle]`). */
    const checkStyleObject = (object: TSESTree.ObjectExpression) => {
      for (const property of object.properties) {
        if (property.type !== AST_NODE_TYPES.Property) continue;
        const name = propertyName(property);
        if (name === null || !PROPERTIES.has(name)) continue;
        const { value } = property;
        if (value.type === AST_NODE_TYPES.Literal && removes(value.value)) report(property.loc);
      }
    };

    return {
      "JSXAttribute[name.name='style'] > JSXExpressionContainer > ObjectExpression":
        checkStyleObject,
      TaggedTemplateExpression(node: TSESTree.TaggedTemplateExpression) {
        const name = tagName(node.tag);
        if (name === null || !tags.has(name)) return;
        const css = node.quasi.quasis.map((quasi) => quasi.value.raw).join("");
        if (cssRemoves(css)) report(node.loc);
      },
      /** Angular `styles: ["button:focus { outline: none }"]` and `styles: \`...\`` in `@Component`. */
      "Decorator > CallExpression[callee.name='Component'] > ObjectExpression > Property[key.name='styles']"(
        node: TSESTree.Property,
      ) {
        const values =
          node.value.type === AST_NODE_TYPES.ArrayExpression ? node.value.elements : [node.value];
        for (const value of values) {
          let css: string | null = null;
          if (value?.type === AST_NODE_TYPES.Literal && typeof value.value === "string")
            css = value.value;
          if (value?.type === AST_NODE_TYPES.TemplateLiteral)
            css = value.quasis.map((q) => q.value.raw).join("");
          if (css !== null && cssRemoves(css)) report(value!.loc);
        }
      },
      TextAttribute(node: TemplateTextAttribute) {
        if (node.name === "style" && cssRemoves(`;${node.value};`)) report(node.loc);
      },
      BoundAttribute(node: TemplateBoundAttribute) {
        const expression = boundExpression(node);
        if (PROPERTIES.has(node.name)) {
          const value =
            expression?.type === "LiteralPrimitive"
              ? (expression as unknown as { value: unknown }).value
              : templateString(expression);
          if (removes(value)) report(node.loc);
          return;
        }
        if (
          (node.name === "ngStyle" || node.name === "style") &&
          expression?.type === "LiteralMap"
        ) {
          const map = expression as TemplateLiteralMap;
          map.keys.forEach(({ key }, index) => {
            const value = map.values[index];
            if (PROPERTIES.has(key) && removes((value as { value?: unknown } | undefined)?.value)) {
              report(node.loc);
            }
          });
        }
      },
    };
  },
});
