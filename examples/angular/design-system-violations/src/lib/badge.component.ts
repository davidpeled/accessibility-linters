// expect: a11y-gate/no-focus-outline-removal
// A new component without a story: storybook-a11y-gate's `stories` gate reports it too
// (packages/storybook-gate/tests/story-gate.test.ts).
import { Component } from "@angular/core";

@Component({
  selector: "app-badge",
  templateUrl: "./badge.component.html",
  styles: [":host:focus { outline: 0 }"],
})
export class BadgeComponent {}
