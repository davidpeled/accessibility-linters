import { Icon, type IconName } from "./Icon";

export interface IconButtonProps {
  icon: IconName;
  /** Read by screen readers: the button shows no text. Required by a11y-gate/require-accessible-name. */
  "aria-label": string;
  onClick?: () => void;
}

export function IconButton({ icon, "aria-label": label, onClick }: IconButtonProps) {
  return (
    <button type="button" className="ds-icon-button" aria-label={label} onClick={onClick}>
      <Icon name={icon} />
    </button>
  );
}
