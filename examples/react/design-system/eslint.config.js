// The config a React design system would use. The repo's tests build the same config in
// packages/eslint-plugin/tests/examples.test.ts.
import a11y from "eslint-plugin-a11y-gate";
import tseslint from "typescript-eslint";

export default [
  ...tseslint.configs.recommended,
  a11y.configs.react,
  {
    settings: {
      a11yGate: {
        components: {
          button: "Button",
          iconButton: "IconButton",
          image: "Image",
          textField: "TextField",
        },
        focusRing: "the focusRing style from src/tokens.ts",
      },
    },
  },
];
