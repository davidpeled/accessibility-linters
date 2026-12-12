import { requireAccessibleName } from "../../src/rules/require-accessible-name.js";
import { createRuleTester, createTemplateRuleTester } from "../setup-rule-tester.js";

createRuleTester().run("require-accessible-name (TSX)", requireAccessibleName, {
  valid: [
    "<IconButton aria-label='Close' icon='x' />;",
    "<IconButton aria-labelledby='title' />;",
    "<IconButton aria-label={`Close`} />;",
    "<IconButton aria-label={label ?? fallback} />;",
    "<IconButton aria-label={5} />;",
    "<IconButton label={t('close')} />;",
    "<IconButton {...props} />;",
    "<Image src='a.png' alt='' />;",
    "<Image src='a.png' alt={product.name} />;",
    "<TextField label='Email' />;",
    "<Dialog title='Delete item' />;",
    "<button />;",
    {
      code: "<Avatar name='Ada' />;",
      options: [{ components: { Avatar: { props: ["name", "alt"], criteria: ["1.1.1"] } } }],
    },
    {
      code: "<IconBtn aria-label='Close' />;",
      settings: { a11yGate: { components: { iconButton: "IconBtn" } } },
    },
  ],
  invalid: [
    {
      code: "<IconButton icon='x' onClick={close} />;",
      errors: [
        {
          messageId: "missingName",
          data: {
            component: "IconButton",
            props: "aria-label, aria-labelledby or label",
            guidance:
              "WCAG 1.1.1 Non-text Content, Level A; 4.1.2 Name, Role, Value, Level A. Fix: add aria-label.",
          },
        },
      ],
    },
    { code: "<IconButton aria-label='' />;", errors: [{ messageId: "missingName" }] },
    { code: "<IconButton aria-label={undefined} />;", errors: [{ messageId: "missingName" }] },
    { code: "<IconButton aria-label={false} />;", errors: [{ messageId: "missingName" }] },
    {
      code: "<Image src='a.png' />;",
      errors: [
        {
          messageId: "missingName",
          data: {
            component: "Image",
            props: "alt",
            guidance:
              'WCAG 1.1.1 Non-text Content, Level A. Fix: add alt (alt="" when decorative).',
          },
        },
      ],
    },
    { code: "<Select options={o} />;", errors: [{ messageId: "missingName" }] },
    {
      code: "<IconBtn />;",
      settings: {
        a11yGate: {
          components: { iconButton: "IconBtn" },
          fixes: {
            "require-accessible-name": "pass label with the action, e.g. label={t('close')}",
          },
        },
      },
      errors: [
        {
          messageId: "missingName",
          data: {
            component: "IconBtn",
            props: "aria-label, aria-labelledby or label",
            guidance:
              "WCAG 1.1.1 Non-text Content, Level A; 4.1.2 Name, Role, Value, Level A. Fix: pass label with the action, e.g. label={t('close')}.",
          },
        },
      ],
    },
  ],
});

createTemplateRuleTester().run("require-accessible-name (Angular)", requireAccessibleName, {
  valid: [
    '<ds-icon-button aria-label="Close"></ds-icon-button>',
    '<ds-icon-button [attr.aria-label]="label"></ds-icon-button>',
    '<ds-icon-button [ariaLabel]="label"></ds-icon-button>',
    "<ds-icon-button [label]=\"'close' | translate\"></ds-icon-button>",
    '<ds-image src="a.png" alt=""></ds-image>',
    '<ds-text-field label="Email"></ds-text-field>',
    "<button></button>",
    {
      code: '<button mat-icon-button aria-label="Close"></button>',
      options: [
        {
          components: { "button[mat-icon-button]": { props: ["aria-label"], criteria: ["4.1.2"] } },
        },
      ],
    },
  ],
  invalid: [
    {
      code: '<ds-icon-button icon="x" (click)="close()"></ds-icon-button>',
      errors: [
        {
          messageId: "missingName",
          data: {
            component: "ds-icon-button",
            props: "aria-label, aria-labelledby or label",
            guidance:
              "WCAG 1.1.1 Non-text Content, Level A; 4.1.2 Name, Role, Value, Level A. Fix: add aria-label.",
          },
        },
      ],
    },
    {
      code: '<ds-icon-button aria-label=""></ds-icon-button>',
      errors: [{ messageId: "missingName" }],
    },
    { code: '<ds-image src="a.png"></ds-image>', errors: [{ messageId: "missingName" }] },
    {
      code: "<button mat-icon-button><mat-icon>close</mat-icon></button>",
      options: [
        {
          components: { "button[mat-icon-button]": { props: ["aria-label"], criteria: ["4.1.2"] } },
        },
      ],
      errors: [
        {
          messageId: "missingName",
          data: {
            component: "button[mat-icon-button]",
            props: "aria-label",
            guidance: "WCAG 4.1.2 Name, Role, Value, Level A. Fix: add aria-label.",
          },
        },
      ],
    },
  ],
});
