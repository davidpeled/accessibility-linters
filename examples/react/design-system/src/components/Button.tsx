import type { ReactNode } from "react";

export interface ButtonProps {
  children: ReactNode;
  variant?: "primary" | "secondary";
  onClick?: () => void;
  disabled?: boolean;
}

/** The only element that runs an action. Native <button>: focusable, Enter and Space, role "button". */
export function Button({ children, variant = "primary", onClick, disabled }: ButtonProps) {
  return (
    <button
      type="button"
      className={`ds-button ds-button--${variant}`}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
}
