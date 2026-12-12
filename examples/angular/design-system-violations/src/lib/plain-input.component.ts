// expect: a11y-gate/no-focus-outline-removal
import { Component } from "@angular/core";

@Component({
  selector: "app-plain-input",
  template: "",
  styles: ["input:focus { outline: none; }"],
})
export class PlainInputComponent {}
