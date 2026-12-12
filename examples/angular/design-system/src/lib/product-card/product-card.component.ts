import { Component, input, output } from "@angular/core";
import { ButtonComponent } from "../button/button.component";
import { IconButtonComponent } from "../icon-button/icon-button.component";

@Component({
  selector: "ds-product-card",
  imports: [ButtonComponent, IconButtonComponent],
  templateUrl: "./product-card.component.html",
})
export class ProductCardComponent {
  readonly name = input.required<string>();
  readonly price = input.required<string>();
  readonly photo = input.required<string>();
  readonly added = output<void>();
  readonly favorited = output<void>();
}
