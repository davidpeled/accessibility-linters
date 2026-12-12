import { noFocusOutlineRemoval } from "../../src/rules/no-focus-outline-removal.js";
import { createRuleTester, createTemplateRuleTester } from "../setup-rule-tester.js";

const GUIDANCE =
  "WCAG 2.4.7 Focus Visible, Level AA. Fix: keep the outline, or use the design system's focus ring (its :focus-visible style).";

createRuleTester().run("no-focus-outline-removal (TSX)", noFocusOutlineRemoval, {
  valid: [
    "<div style={{ color: 'red' }} />;",
    "<div style={{ outline: '2px solid blue' }} />;",
    "<div style={{ outline }} />;",
    "<div style={{ ...base, [key]: 'none' }} />;",
    "<div style={styles} />;",
    "const x = { outline: 'none' };",
    "const Button = styled.button`&:focus-visible { outline: 2px solid; }`;",
    "const Button = styled.button`outline: none; &:focus-visible { outline: 2px solid; }`;",
    "const Ring = css`&:focus { outline: none; box-shadow: 0 0 0 2px blue; }`;",
    "const html = sql`outline: none`;",
    "const f = (x as any)`outline: none`;",
    `@Component({ styles: ["button:focus-visible { outline: 2px solid }"] }) class A {}`,
    "@Component({ styles: [] }) class A {}",
    "@Component({ styles: [someVar] }) class A {}",
  ],
  invalid: [
    {
      code: "<button style={{ outline: 'none' }} />;",
      errors: [{ messageId: "outlineRemoved", data: { guidance: GUIDANCE } }],
    },
    { code: "<button style={{ outline: 0 }} />;", errors: [{ messageId: "outlineRemoved" }] },
    {
      code: "<button style={{ outlineStyle: 'none' }} />;",
      errors: [{ messageId: "outlineRemoved" }],
    },
    {
      code: "<button style={{ 'outline-width': '0px' }} />;",
      errors: [{ messageId: "outlineRemoved" }],
    },
    {
      code: "<button style={{ outline: 'none !important' }} />;",
      errors: [{ messageId: "outlineRemoved" }],
    },
    { code: "const B = styled.button`outline: none;`;", errors: [{ messageId: "outlineRemoved" }] },
    {
      code: "const B = styled(Base)`&:focus { outline: 0 }`;",
      errors: [{ messageId: "outlineRemoved" }],
    },
    {
      code: "const B = styled.button.attrs({})`color: red; outline-style: none`;",
      errors: [{ messageId: "outlineRemoved" }],
    },
    {
      code: "const g = css`*:focus { outline: none }`;",
      settings: { a11yGate: { focusRing: "the focusRing mixin from @acme/tokens" } },
      errors: [
        {
          messageId: "outlineRemoved",
          data: {
            guidance:
              "WCAG 2.4.7 Focus Visible, Level AA. Fix: keep the outline, or use the focusRing mixin from @acme/tokens.",
          },
        },
      ],
    },
    {
      code: "const g = tw`outline: none`;",
      options: [{ tags: ["tw"] }],
      errors: [{ messageId: "outlineRemoved" }],
    },
    {
      code: "const g = css`outline: none; box-shadow: none`;",
      options: [{ allowWith: [":focus-visible"] }],
      errors: [{ messageId: "outlineRemoved" }],
    },
    {
      code: `@Component({ styles: ["button:focus { outline: none }"] }) class A {}`,
      errors: [{ messageId: "outlineRemoved" }],
    },
    {
      code: "@Component({ styles: `:host:focus { outline: none; }` }) class A {}",
      errors: [{ messageId: "outlineRemoved" }],
    },
  ],
});

createTemplateRuleTester().run("no-focus-outline-removal (Angular)", noFocusOutlineRemoval, {
  valid: [
    '<button style="color: red"></button>',
    '<button style="outline: 2px solid"></button>',
    "<button [style.outline]=\"'2px solid'\"></button>",
    '<button [style.outline]="ring"></button>',
    "<button [ngStyle]=\"{ color: 'red' }\"></button>",
    '<button [ngStyle]="styles"></button>',
    '<button [disabled]="true"></button>',
  ],
  invalid: [
    {
      code: '<button style="outline: none"></button>',
      errors: [{ messageId: "outlineRemoved", data: { guidance: GUIDANCE } }],
    },
    {
      code: '<button style="color: red; outline:0"></button>',
      errors: [{ messageId: "outlineRemoved" }],
    },
    {
      code: "<button [style.outline]=\"'none'\"></button>",
      errors: [{ messageId: "outlineRemoved" }],
    },
    {
      code: '<button [style.outline-width]="0"></button>',
      errors: [{ messageId: "outlineRemoved" }],
    },
    {
      code: "<button [ngStyle]=\"{ outline: 'none' }\"></button>",
      errors: [{ messageId: "outlineRemoved" }],
    },
    {
      code: "<button [style]=\"{ 'outline-style': 'none' }\"></button>",
      errors: [{ messageId: "outlineRemoved" }],
    },
  ],
});
