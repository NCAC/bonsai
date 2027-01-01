/**
 * Registry of the invariants — generation and check.
 *
 *   pnpm invariants         regenerates docs/invariants/generated/ (arbre.md and roles/*.md)
 *   pnpm invariants:check   fails if the registry is inconsistent, if the generated file is stale,
 *                           or if the table of the spec contradicts the state of a line of the registry
 *
 * Sources: docs/invariants/principes.yaml and docs/invariants/P*.yaml.
 * Citations `I<n>` are detected in every *.test.ts / *.test-d.ts file of the repository.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { collectCitations } from "./invariants.citations";
import { loadRegistry } from "./invariants.load";
import { checkSpecTable } from "./invariants.spec-table";
import { TReport } from "./invariants.types";
import { validateProofs, validateSchema } from "./invariants.validate";
import { renderRoleViews } from "./render/invariants.render-roles";
import { renderTree } from "./render/invariants.render-tree";

const ROOT = process.cwd();
const DIRECTORY = join(ROOT, "docs/invariants");
const OUT = join(DIRECTORY, "generated/arbre.md");
const ROLES_DIRECTORY = join(DIRECTORY, "generated/roles");

const report: TReport = { errors: [], warnings: [] };
const { errors, warnings } = report;

const registry = loadRegistry(DIRECTORY, report);
const { lines, branches } = registry;
validateSchema(registry.principles, { lines, report });
const citations = collectCitations(ROOT, { lines, report });
validateProofs(lines, { citations, report });
checkSpecTable(join(ROOT, "docs/spec/reference/invariants.md"), { lines, report });

const markdown = renderTree(registry, citations);
const views = renderRoleViews(registry, citations);

// ---------- write / check ----------
const outputs = new Map<string, string>([[OUT, markdown]]);
for (const [fileName, content] of views) outputs.set(join(ROLES_DIRECTORY, fileName), content);

if (process.argv.includes("--check")) {
  for (const [path, content] of outputs) {
    if (!existsSync(path) || readFileSync(path, "utf8") !== content) {
      errors.push(
        `${relative(ROOT, path)} n'est pas à jour : lancer "pnpm invariants"`
      );
    }
  }
  if (existsSync(ROLES_DIRECTORY)) {
    for (const fileName of readdirSync(ROLES_DIRECTORY)) {
      if (!views.has(fileName)) {
        errors.push(
          `${relative(ROOT, join(ROLES_DIRECTORY, fileName))} n'est plus généré : le supprimer`
        );
      }
    }
  }
} else {
  for (const [path, content] of outputs) {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, content);
  }
  console.log(
    `✔ ${
      relative(ROOT, OUT)
    } + ${views.size} vue(s) par rôle (${lines.length} lignes, ${branches.length} branche(s))`
  );
}

for (const warning of warnings) console.warn(`⚠ ${warning}`);
for (const error of errors) console.error(`✖ ${error}`);
process.exit(errors.length ? 1 : 0);
