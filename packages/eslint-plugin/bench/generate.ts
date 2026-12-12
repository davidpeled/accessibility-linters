/**
 * Generates a synthetic design-system app with a given number of files and lines per file: React components,
 * Angular templates and Angular components with styles, so every rule has work to do and the files report
 * nothing.
 *
 * Each member mixes design-system components, native elements with handlers that are allowed (`<button>`,
 * `<a href>`), inline styles and attributes, which is denser in elements than typical component code.
 */
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

interface Template {
  path: (name: string) => string;
  head: (name: string) => string;
  member: (name: string, index: number) => string;
  tail: string;
}

const pascal = (value: string): string => value.charAt(0).toUpperCase() + value.slice(1);

const TEMPLATES: Template[] = [
  {
    path: (n) => `react/components/${pascal(n)}.tsx`,
    head: (n) =>
      `import { Button, IconButton, Image } from "@acme/ui";\n\nexport function ${pascal(n)}({ count, onSelect }: { count: number; onSelect: (index: number) => void }) {\n  return (\n    <section className="list">\n`,
    member: (_n, i) =>
      `      <li key="${i}" className={count > ${i} ? "row active" : "row"} style={{ padding: 4, outline: "1px solid" }}>\n` +
      `        <Image src="item${i}.png" alt="Item ${i}" />\n` +
      `        <Button onClick={() => onSelect(${i})}>Open ${i}</Button>\n` +
      `        <IconButton icon="close" aria-label="Remove ${i}" onClick={() => onSelect(-${i})} />\n` +
      `        <a href="/items/${i}">Details</a>\n` +
      `      </li>\n`,
    tail: "    </section>\n  );\n}\n",
  },
  {
    path: (n) => `angular/${n}/${n}.component.html`,
    head: () => "<section>\n",
    member: (_n, i) =>
      `  <div class="row" [class.active]="count > ${i}" style="padding: 4px">\n` +
      `    <ds-image src="item${i}.png" alt="Item ${i}"></ds-image>\n` +
      `    <ds-button (pressed)="select(${i})">Open ${i}</ds-button>\n` +
      `    <ds-icon-button icon="close" [label]="'Remove ' + ${i}" (pressed)="remove(${i})"></ds-icon-button>\n` +
      `    <a routerLink="/items/${i}" [style.outline]="'2px solid'">Details</a>\n` +
      `  </div>\n`,
    tail: "</section>\n",
  },
  {
    path: (n) => `angular/${n}/${n}.component.ts`,
    head: (n) =>
      `import { Component } from "@angular/core";\n\n@Component({\n  selector: "app-${n}",\n  templateUrl: "./${n}.component.html",\n  styles: [":host { display: block }", "button:focus-visible { box-shadow: 0 0 0 2px blue; }"],\n})\nexport class ${pascal(n)}Component {\n  count = 0;\n`,
    member: (_n, i) =>
      `\n  select${i}(index: number): number {\n    const next = index > ${i} ? index : ${i};\n    this.count = next;\n    return next;\n  }\n`,
    tail: "}\n",
  },
];

function renderFile(template: Template, name: string, targetLines: number): string {
  let content = template.head(name);
  let index = 0;
  while (content.split("\n").length + template.tail.split("\n").length - 1 < targetLines) {
    content += template.member(name, index++);
  }
  return content + template.tail;
}

/** Writes `fileCount` files of about `linesPerFile` lines under `root`. */
export function generateRepo(root: string, fileCount: number, linesPerFile: number): void {
  rmSync(root, { recursive: true, force: true });
  for (let file = 0; file < fileCount; file++) {
    const template = TEMPLATES[file % TEMPLATES.length]!;
    const name = `feature${Math.floor(file / TEMPLATES.length)}`;
    const path = join(root, "src", template.path(name));
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, renderFile(template, name, linesPerFile));
  }
}
