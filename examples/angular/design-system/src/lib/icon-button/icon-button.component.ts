import { Component, input, output } from "@angular/core";

/** A button that shows only an icon. `label` is required: a11y-gate/require-accessible-name checks callers. */
@Component({
  selector: "ds-icon-button",
  templateUrl: "./icon-button.component.html",
})
export class IconButtonComponent {
  readonly icon = input.required<string>();
  readonly label = input.required<string>();
  readonly pressed = output<void>();
}
