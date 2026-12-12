export type IconName = "close" | "cart" | "search";

/** Decorative: the control around it carries the name. */
export function Icon({ name }: { name: IconName }) {
  return <svg className={`ds-icon ds-icon--${name}`} aria-hidden="true" focusable="false" />;
}
