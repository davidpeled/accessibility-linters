import { AST_NODE_TYPES, type TSESTree } from "@typescript-eslint/utils";

/** `div`, `Button`, `Foo.Bar`, `svg:rect`. */
export function jsxName(name: TSESTree.JSXTagNameExpression): string {
  switch (name.type) {
    case AST_NODE_TYPES.JSXIdentifier:
      return name.name;
    case AST_NODE_TYPES.JSXNamespacedName:
      return `${name.namespace.name}:${name.name.name}`;
    default:
      return `${jsxName(name.object)}.${name.property.name}`;
  }
}

/** Whether the JSX name is a native element (`div`), not a component (`Button`, `ui.Button`). */
export const isNativeElement = (name: string): boolean => /^[a-z][a-z0-9-]*$/.test(name);

/** The attribute called `name` (case-sensitive), ignoring spreads. */
export function jsxAttribute(
  element: TSESTree.JSXOpeningElement,
  name: string,
): TSESTree.JSXAttribute | undefined {
  return element.attributes.find(
    (attribute): attribute is TSESTree.JSXAttribute =>
      attribute.type === AST_NODE_TYPES.JSXAttribute &&
      attribute.name.type === AST_NODE_TYPES.JSXIdentifier &&
      attribute.name.name === name,
  );
}

export const hasSpread = (element: TSESTree.JSXOpeningElement): boolean =>
  element.attributes.some((attribute) => attribute.type === AST_NODE_TYPES.JSXSpreadAttribute);

/**
 * The static value of an attribute: the string of `role="button"` or `role={"button"}`, `true` for a bare
 * attribute, `undefined` for `{undefined}`, and `null` when it is computed at runtime.
 */
export function jsxStaticValue(
  attribute: TSESTree.JSXAttribute,
): string | number | boolean | undefined | null {
  const { value } = attribute;
  if (value === null) return true;
  if (value.type === AST_NODE_TYPES.Literal) return value.value as string;
  if (value.type !== AST_NODE_TYPES.JSXExpressionContainer) return null;
  const expression = value.expression;
  if (expression.type === AST_NODE_TYPES.Literal) {
    const literal = expression.value;
    return typeof literal === "string" ||
      typeof literal === "number" ||
      typeof literal === "boolean"
      ? literal
      : null;
  }
  if (expression.type === AST_NODE_TYPES.Identifier && expression.name === "undefined")
    return undefined;
  if (expression.type === AST_NODE_TYPES.TemplateLiteral && expression.expressions.length === 0) {
    return expression.quasis[0]?.value.cooked ?? null;
  }
  return null;
}
