/** Design tokens. Text and surface pairs are chosen for at least 4.5:1 contrast (WCAG 1.4.3). */
export const tokens = {
  text: { primary: "#1a1a1a", inverse: "#ffffff" },
  surface: { default: "#ffffff", brand: "#0b57d0" },
  focusRing: "0 0 0 3px #0b57d0",
} as const;

/** The focus style every interactive component uses (WCAG 2.4.7). */
export const focusRing = `
  outline: none;
  &:focus-visible { box-shadow: ${tokens.focusRing}; }
`;
