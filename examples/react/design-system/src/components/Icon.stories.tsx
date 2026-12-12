import type { Meta, StoryObj } from "@storybook/react-vite";
import { Icon } from "./Icon";

const meta = { component: Icon, args: { name: "cart" } } satisfies Meta<typeof Icon>;
export default meta;

export const Cart: StoryObj<typeof meta> = {};
