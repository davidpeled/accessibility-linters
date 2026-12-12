import type { Meta, StoryObj } from "@storybook/react-vite";
import { ProductCard } from "./ProductCard";

const meta = {
  component: ProductCard,
  args: { name: "Mug", price: "$12", photo: "mug.png", onAdd: () => {}, onFavorite: () => {} },
} satisfies Meta<typeof ProductCard>;
export default meta;

export const Default: StoryObj<typeof meta> = {};
