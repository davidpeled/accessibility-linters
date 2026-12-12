import type { Meta, StoryObj } from "@storybook/angular";
import { IconButtonComponent } from "./icon-button.component";

const meta: Meta<IconButtonComponent> = {
  component: IconButtonComponent,
  render: () => ({ template: `<ds-icon-button icon="close" label="Close"></ds-icon-button>` }),
};
export default meta;

export const Close: StoryObj<IconButtonComponent> = {};
