// expect: a11y-gate/prefer-design-system-component, a11y-gate/jsx-a11y/click-events-have-key-events, a11y-gate/jsx-a11y/no-static-element-interactions
export function ClickableCard({ open }: { open: () => void }) {
  return <div onClick={open}>Open the product</div>;
}
