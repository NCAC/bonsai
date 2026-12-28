import type { TErrorEntry } from "../../packages/error/src/error.catalogue.types";

/** A cell of a Markdown table: pipes escaped, on one line. */
const cell = (text: string): string => text.replace(/\|/g, "\\|").replace(/\n/g, " ");

/** The reference page of the errors, from the catalogue. */
export function renderCatalogue(
  sections: ReadonlyArray<{ title: string; entries: Readonly<Record<string, TErrorEntry>> }>,
  raisers: ReadonlyMap<string, ReadonlyArray<string>>
): string {
  const count = sections.reduce((total, section) => total + Object.keys(section.entries).length, 0);
  const lines = [
    "# Catalogue des erreurs",
    "",
    "> Généré par `pnpm errors` depuis `packages/error/src/catalogue/` ([ADR-42](../../adr/ADR-42-catalogue-des-erreurs.md)).",
    "> Ne pas modifier à la main : `pnpm errors:check` le vérifie en CI et au commit.",
    "",
    `Toute erreur levée par le framework est un \`BonsaiError\` dont le \`code\` est l'un des ${count} codes ci-dessous ;`,
    "le compilateur refuse tout autre code. Chaque erreur porte :",
    "",
    "- `code` : identifiant stable, à tester plutôt que le message ;",
    "- `message` : ce qui s'est passé, avec les noms en cause ;",
    "- `suggestion` : quoi faire — celle donnée au point de levée quand elle dépend du contexte, sinon le remède du code ;",
    "- `component` : le composant en cause, `\"\"` sinon ; `cause` : l'erreur d'origine, quand elle en rapporte une.",
    "",
    "Les textes du catalogue sont en anglais, comme les messages qu'ils complètent à l'exécution.",
    ""
  ];
  for (const section of sections) {
    lines.push(`## ${section.title}`, "");
    lines.push(
      "| Code | Levée quand | Remède | Règle | Paquets |",
      "| --- | --- | --- | --- | --- |"
    );
    for (const [code, entry] of Object.entries(section.entries)) {
      const packages = (raisers.get(code) ?? []).map((name) => `\`${name}\``).join(", ");
      lines.push(
        `| \`${code}\` | ${cell(entry.when)} | ${cell(entry.remedy)} | ${
          cell(entry.rule)
        } | ${packages} |`
      );
    }
    lines.push("");
  }
  return lines.join("\n");
}
