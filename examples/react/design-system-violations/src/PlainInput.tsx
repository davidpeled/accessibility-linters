// expect: a11y-gate/no-focus-outline-removal
export function PlainInput() {
  return <input aria-label="Search" style={{ outline: "none" }} />;
}
