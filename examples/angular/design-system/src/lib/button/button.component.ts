import { Component, input, output } from "@angular/core";

/** The only element that runs an action. Native <button>: focusable, Enter and Space, role "button". */
@Component({
  selector: "ds-button",
  templateUrl: "./button.component.html",
  styles: [":host button:focus-visible { box-shadow: 0 0 0 3px #0b57d0; outline: none; }"],
})
export class ButtonComponent {
  readonly variant = input<"primary" | "secondary">("primary");
  readonly disabled = input(false);
  readonly pressed = output<void>();
}
