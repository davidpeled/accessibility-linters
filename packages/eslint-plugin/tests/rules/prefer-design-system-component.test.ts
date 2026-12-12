import { preferDesignSystemComponent } from "../../src/rules/prefer-design-system-component.js";
import { createRuleTester, createTemplateRuleTester } from "../setup-rule-tester.js";

const KEYBOARD = "WCAG 2.1.1 Keyboard, Level A; 4.1.2 Name, Role, Value, Level A.";

createRuleTester().run("prefer-design-system-component (TSX)", preferDesignSystemComponent, {
  valid: [
    "<Button onClick={save}>Save</Button>;",
    "<button type='button' onClick={save}>Save</button>;",
    "<a href='/cart' onClick={track}>Cart</a>;",
    "<div className='card'>Text</div>;",
    "<div role='region' aria-label='Cart' />;",
    "<ui.Panel onClick={open} />;",
    "<svg:rect onClick={open} />;",
    "<div role={role} onFocus={f} />;",
    // a replacement list without the role entries
    {
      code: "<span role='button' />;",
      options: [
        { replacements: [{ elements: ["div"], when: "interactive", use: "button", criteria: [] }] },
      ],
    },
  ],
  invalid: [
    {
      code: "<div onClick={open}>Open</div>;",
      errors: [
        {
          messageId: "preferComponent",
          data: {
            element: "div",
            condition: " with an event handler",
            guidance: `${KEYBOARD} Fix: use <Button>, which handles focus, keyboard and role.`,
          },
        },
      ],
    },
    { code: "<span onKeyDown={key} />;", errors: [{ messageId: "preferComponent" }] },
    { code: "<a onClick={go}>Go</a>;", errors: [{ messageId: "preferComponent" }] },
    {
      code: "<div role='button' tabIndex={0} onClick={go} onKeyDown={key} />;",
      errors: [{ messageId: "preferComponent" }],
    },
    {
      code: "<li role={'link'}>Docs</li>;",
      errors: [
        {
          messageId: "preferComponent",
          data: {
            element: "li",
            condition: ' with role="link"',
            guidance: `${KEYBOARD} Fix: use <AcmeLink>, which handles focus, keyboard and role.`,
          },
        },
      ],
      settings: { a11yGate: { components: { link: "AcmeLink" } } },
    },
    {
      code: "<div role='dialog' />;",
      errors: [{ messageId: "preferComponent" }],
    },
    {
      code: "<input type='checkbox' role='switch' />;",
      errors: [{ messageId: "preferComponent" }],
    },
    {
      code: "<select />;",
      options: [
        {
          extraReplacements: [
            { elements: ["select"], when: "always", use: "select", criteria: ["4.1.2"] },
          ],
        },
      ],
      errors: [
        {
          messageId: "preferComponent",
          data: {
            element: "select",
            condition: "",
            guidance: "WCAG 4.1.2 Name, Role, Value, Level A. Fix: use the Acme menu.",
          },
        },
      ],
      settings: { a11yGate: { fixes: { "prefer-design-system-component": "use the Acme menu" } } },
    },
    {
      code: "<button />;",
      options: [
        {
          replacements: [{ elements: ["button"], when: "always", use: "AcmeButton", criteria: [] }],
        },
      ],
      errors: [{ messageId: "preferComponent" }],
    },
  ],
});

createTemplateRuleTester().run(
  "prefer-design-system-component (Angular)",
  preferDesignSystemComponent,
  {
    valid: [
      '<ds-button (click)="save()">Save</ds-button>',
      '<button type="button" (click)="save()">Save</button>',
      '<a routerLink="/cart" (click)="track()">Cart</a>',
      '<a [href]="url" (click)="track()">Cart</a>',
      '<div class="card" (focusin)="track()">Text</div>',
      "<ng-container></ng-container>",
    ],
    invalid: [
      {
        code: '<div (click)="open()">Open</div>',
        errors: [
          {
            messageId: "preferComponent",
            data: {
              element: "div",
              condition: " with an event handler",
              guidance: `${KEYBOARD} Fix: use <ds-button>, which handles focus, keyboard and role.`,
            },
          },
        ],
      },
      { code: '<span (keydown.enter)="go()"></span>', errors: [{ messageId: "preferComponent" }] },
      { code: '<a (click)="go()">Go</a>', errors: [{ messageId: "preferComponent" }] },
      { code: '<div role="button"></div>', errors: [{ messageId: "preferComponent" }] },
      { code: "<div [attr.role]=\"'link'\"></div>", errors: [{ messageId: "preferComponent" }] },
      {
        code: '<div role="checkbox"></div>',
        settings: { a11yGate: { templateComponents: { checkbox: "acme-checkbox" } } },
        errors: [
          {
            messageId: "preferComponent",
            data: {
              element: "div",
              condition: ' with role="checkbox"',
              guidance: `${KEYBOARD} Fix: use <acme-checkbox>, which handles focus, keyboard and role.`,
            },
          },
        ],
      },
    ],
  },
);
