// Package size gate. Run with `npm run check:size` after `npm run build`; `npm run check` and CI run it too.
//
//   node scripts/check-package-size.mjs [package ...]
//
// Packs every publishable workspace, or only the named ones (dry run, nothing is written), and fails when a
// package grows past its budget or would publish files that only belong in the repository (sources, tests,
// benchmarks, fixtures).
// Raise a budget on purpose, in the same PR that explains why the package grew.
import { execFileSync } from "node:child_process";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");

/** Budgets per package, in bytes. `packed` is the .tgz users download; `unpacked` is what lands in node_modules. */
const BUDGETS = {
  "eslint-plugin-a11y-gate": { packed: 50_000, unpacked: 200_000 },
  "storybook-a11y-gate": { packed: 50_000, unpacked: 200_000 },
};

/** Paths that must never be published. */
const FORBIDDEN = [
  /^src\//,
  /^tests?\//,
  /^bench\//,
  /^scripts\//,
  /(^|\/)fixtures\//,
  /\.(spec|test)\.[cm]?[jt]sx?$/,
  /(^|\/)\.env/,
];

const kb = (bytes) => `${(bytes / 1000).toFixed(1)} kB`;
const problems = [];

const only = process.argv.slice(2);
for (const name of only) {
  if (!(name in BUDGETS)) {
    console.error(`Unknown package "${name}". Known: ${Object.keys(BUDGETS).join(", ")}`);
    process.exit(2);
  }
}
for (const [name, budget] of Object.entries(BUDGETS)) {
  if (only.length > 0 && !only.includes(name)) continue;
  const output = execFileSync("npm", ["pack", "--dry-run", "--json", "--workspace", name], {
    cwd: root,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });
  const [pack] = JSON.parse(output);
  const files = pack.files.map((file) => file.path);

  console.log(
    `${name}: ${kb(pack.size)} packed (budget ${kb(budget.packed)}), ${kb(pack.unpackedSize)} unpacked (budget ${kb(budget.unpacked)}), ${files.length} files`,
  );
  if (!files.some((file) => file.startsWith("dist/")))
    problems.push(`✗ ${name} has no dist/ files. Run npm run build first.`);
  if (pack.size > budget.packed)
    problems.push(`✗ ${name} packs to ${kb(pack.size)}, over its ${kb(budget.packed)} budget.`);
  if (pack.unpackedSize > budget.unpacked) {
    problems.push(
      `✗ ${name} unpacks to ${kb(pack.unpackedSize)}, over its ${kb(budget.unpacked)} budget.`,
    );
  }
  for (const file of files.filter((file) => FORBIDDEN.some((pattern) => pattern.test(file)))) {
    problems.push(`✗ ${name} would publish ${file}, which belongs in the repository only.`);
  }
}

if (problems.length > 0) {
  problems.forEach((problem) => console.error(problem));
  process.exit(1);
}
console.log("✓ package sizes OK");
