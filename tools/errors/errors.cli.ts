/**
 * Catalogue des erreurs — génération et contrôle (ADR-42).
 *
 *   pnpm errors         régénère docs/spec/reference/erreurs.md
 *   pnpm errors:check   échoue si la page n'est pas à jour, ou si un code du catalogue n'est levé par aucun paquet
 *
 * Source : packages/error/src/catalogue/*.ts. Le compilateur garantit déjà
 * l'autre sens : un `BonsaiError` ne porte qu'un code du catalogue.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { DOMAIN_ERRORS } from "../../packages/error/src/catalogue/error.catalogue-domain";
import { HOST_ERRORS } from "../../packages/error/src/catalogue/error.catalogue-host";
import { KERNEL_ERRORS } from "../../packages/error/src/catalogue/error.catalogue-kernel";
import { VIEW_ERRORS } from "../../packages/error/src/catalogue/error.catalogue-view";
import type { TErrorEntry } from "../../packages/error/src/error.catalogue.types";
import { collectRaisers } from "./errors.raisers";
import { renderCatalogue } from "./errors.render";

const ROOT = process.cwd();
const OUT = join(ROOT, "docs/spec/reference/erreurs.md");

const sections: ReadonlyArray<{ title: string; entries: Readonly<Record<string, TErrorEntry>> }> = [
  { title: "Noyau d'exécution", entries: KERNEL_ERRORS },
  { title: "Application, Features, Entities, Composers, routeur", entries: DOMAIN_ERRORS },
  { title: "Adaptateurs de l'hôte", entries: HOST_ERRORS },
  { title: "Interface : Views, Behaviors, templates", entries: VIEW_ERRORS }
];

const codes = sections.flatMap((section) => Object.keys(section.entries));
const raisers = collectRaisers(ROOT, codes);
const errors: string[] = [];
for (const code of codes) {
  if (raisers.get(code)!.length === 0) {
    errors.push(`${code} n'est levé par aucun paquet : le retirer du catalogue`);
  }
}

const markdown = renderCatalogue(sections, raisers);
if (process.argv.includes("--check")) {
  if (!existsSync(OUT) || readFileSync(OUT, "utf8") !== markdown) {
    errors.push(`${relative(ROOT, OUT)} n'est pas à jour : lancer "pnpm errors"`);
  }
} else {
  writeFileSync(OUT, markdown);
  console.log(`✔ ${relative(ROOT, OUT)} (${codes.length} codes)`);
}

for (const error of errors) console.error(`✖ ${error}`);
process.exit(errors.length ? 1 : 0);
