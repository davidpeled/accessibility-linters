import type { Meta, StoryObj } from "@storybook/angular";
import { ButtonComponent } from "./button.component";

const meta: Meta<ButtonComponent> = {
  component: ButtonComponent,
  render: (args) => ({ props: args, template: `<ds-button [variant]="variant">Save</ds-button>` }),
};
export default meta;

export const Primary: StoryObj<ButtonComponent> = {};
export const Secondary: StoryObj<ButtonComponent> = { args: { variant: "secondary" } as never };
