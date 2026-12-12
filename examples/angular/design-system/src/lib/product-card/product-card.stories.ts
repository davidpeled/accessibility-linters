import type { Meta, StoryObj } from "@storybook/angular";
import { ProductCardComponent } from "./product-card.component";

const meta: Meta<ProductCardComponent> = {
  component: ProductCardComponent,
  args: { name: "Mug", price: "$12", photo: "mug.png" } as never,
};
export default meta;

export const Default: StoryObj<ProductCardComponent> = {};
