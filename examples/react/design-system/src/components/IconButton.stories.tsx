import type { Meta, StoryObj } from "@storybook/react-vite";
import { IconButton } from "./IconButton";

const meta = {
  component: IconButton,
  args: { icon: "close", "aria-label": "Close" },
} satisfies Meta<typeof IconButton>;
export default meta;

export const Close: StoryObj<typeof meta> = {};
