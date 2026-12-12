// expect: a11y-gate/require-accessible-name
import { IconButton } from "../../design-system/src/components/IconButton";

export function CloseButton({ close }: { close: () => void }) {
  return <IconButton icon="close" onClick={close} />;
}
