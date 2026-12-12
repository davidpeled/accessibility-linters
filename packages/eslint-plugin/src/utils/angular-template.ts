/**
 * The few node shapes of `@angular-eslint/template-parser` that the rules read. The parser exposes Angular
 * compiler nodes with an ESLint `type` and `loc`; ESLint sets `parent` while it traverses.
 */
import type { TSESTree } from "@typescript-eslint/utils";

export interface TemplateNode {
  type: string;
  loc: TSESTree.SourceLocation;
  parent?: TemplateNode | null;
}

export interface TemplateElement extends TemplateNode {
  type: "Element" | "Template";
  name?: string;
  tagName?: string | null;
  attributes: TemplateTextAttribute[];
  inputs: TemplateBoundAttribute[];
  templateAttrs?: (TemplateTextAttribute | TemplateBoundAttribute)[];
  i18n?: unknown;
}

export interface TemplateText extends TemplateNode {
  type: "Text";
  value: string;
}

export interface TemplateTextAttribute extends TemplateNode {
  type: "TextAttribute";
  name: string;
  value: string;
  i18n?: unknown;
}

export interface TemplateBoundAttribute extends TemplateNode {
  type: "BoundAttribute";
  name: string;
  value: TemplateNode & { ast?: TemplateNode };
  i18n?: unknown;
}

export interface TemplateInterpolation extends TemplateNode {
  type: "Interpolation";
  strings: string[];
  expressions: TemplateNode[];
}

export interface TemplateLiteralPrimitive extends TemplateNode {
  type: "LiteralPrimitive";
  value: unknown;
}

export interface TemplateBindingPipe extends TemplateNode {
  type: "BindingPipe";
  name: string;
  exp: TemplateNode;
  args: TemplateNode[];
}

export interface TemplateCall extends TemplateNode {
  type: "Call" | "SafeCall";
  receiver: TemplateNode & { name?: string; receiver?: TemplateNode };
  args: TemplateNode[];
}

/** The string value of a template `LiteralPrimitive`, otherwise `null`. */
export function templateString(node: TemplateNode | undefined): string | null {
  if (node?.type !== "LiteralPrimitive") return null;
  const { value } = node as TemplateLiteralPrimitive;
  return typeof value === "string" ? value : null;
}

/** Whether `element` has a static or bound attribute called `name`. */
export function hasAttribute(element: TemplateElement, name: string): boolean {
  const match = (attribute: { name: string }) => attribute.name === name;
  return (
    element.attributes.some(match) ||
    element.inputs.some(match) ||
    (element.templateAttrs ?? []).some(match)
  );
}

export interface TemplateBoundEvent extends TemplateNode {
  type: "BoundEvent";
  /** `click`, or `keydown.enter` for a key event. */
  name: string;
}

/** An element with its `(event)` bindings, which `TemplateElement` leaves out. */
export interface TemplateElementWithOutputs extends TemplateElement {
  outputs: TemplateBoundEvent[];
}

export interface TemplateLiteralMap extends TemplateNode {
  type: "LiteralMap";
  keys: { key: string; quoted: boolean }[];
  values: TemplateNode[];
}

/** The expression AST of a bound attribute (`[x]="expr"`): the parser wraps it in an `ASTWithSource`. */
export function boundExpression(attribute: TemplateBoundAttribute): TemplateNode | undefined {
  const value = attribute.value;
  return value.ast ?? value;
}
