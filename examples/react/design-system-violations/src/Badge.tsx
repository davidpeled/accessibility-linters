// expect: a11y-gate/jsx-a11y/alt-text
// A new component without a story: storybook-a11y-gate's `stories` gate reports it too
// (packages/storybook-gate/tests/story-gate.test.ts).
export function Badge({ icon }: { icon: string }) {
  return <img src={icon} />;
}
