import type { Meta, StoryObj } from "@storybook/react-vite";
import { TextField } from "./TextField";

const meta = {
  component: TextField,
  args: { label: "Email", value: "", onChange: () => {}, autoComplete: "email" },
} satisfies Meta<typeof TextField>;
export default meta;

export const Empty: StoryObj<typeof meta> = {};
