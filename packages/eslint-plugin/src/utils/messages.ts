import { describeCriteria } from "./wcag.js";

/**
 * The guidance every report ends with: the WCAG criteria and the approved component or prop.
 *
 *   `WCAG 1.1.1 Non-text Content, Level A. Fix: use <Image> with an alt prop.`
 */
export function guidance(criteria: readonly string[], fix: string): string {
  const wcag = describeCriteria(criteria);
  return [wcag && `${wcag}.`, fix && `Fix: ${fix.replace(/\.$/, "")}.`].filter(Boolean).join(" ");
}

/** Replaces `{{ name }}` placeholders the way ESLint does, leaving unknown ones as they are. */
export function interpolate(message: string, data: Record<string, unknown> | undefined): string {
  if (!data) return message;
  return message.replace(/\{\{([^{}]+?)\}\}/g, (whole, key: string) => {
    const name = key.trim();
    return name in data ? String(data[name]) : whole;
  });
}
