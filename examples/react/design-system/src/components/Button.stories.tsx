import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "./Button";

const meta = { component: Button, args: { children: "Save" } } satisfies Meta<typeof Button>;
export default meta;

export const Primary: StoryObj<typeof meta> = {};
export const Secondary: StoryObj<typeof meta> = { args: { variant: "secondary" } };
export const Disabled: StoryObj<typeof meta> = { args: { disabled: true } };
