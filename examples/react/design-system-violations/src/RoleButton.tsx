// expect: a11y-gate/prefer-design-system-component
// A hand-rolled button that passes jsx-a11y (role, tabIndex, key handler) but duplicates <Button>.
export function RoleButton({ go }: { go: () => void }) {
  return (
    <span role="button" tabIndex={0} onClick={go} onKeyDown={go}>
      Go
    </span>
  );
}
