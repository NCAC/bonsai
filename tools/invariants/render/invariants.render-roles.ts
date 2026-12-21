import { GENERATED, ROLES, STATES } from "../invariants.constants";
import { TCitation, TLine, TRegistry } from "../invariants.types";
import { tag } from "./invariants.render-tree";

const invariantNumber = (id: string) => parseInt(id.slice(1));
const count = (selection: TLine[]) =>
  Object.fromEntries(
    STATES.map((state) => [state, selection.filter((line) => line.state === state).length])
  ) as Record<(typeof STATES)[number], number>;
const fileOf = (role: string) => `${role.toLowerCase()}.md`;

/**
 * Renders the views by role: one file per role (its gaps, then its lines by
 * principle, then the cross-cutting rules) and their `README.md` index.
 * Keys are file names in the `roles/` directory.
 */
export function renderRoleViews(
  { principles, lines, remarks }: TRegistry,
  citations: Map<string, TCitation>
): Map<string, string> {
  const byId = new Map(lines.map((line) => [line.id, line]));
  /** Principle reached by following the principal parent. */
  const principeOf = (line: TLine): string => {
    let parent = line.parents[0];
    while (byId.has(parent)) parent = byId.get(parent)!.parents[0];
    return parent;
  };
  const item = (line: TLine) =>
    `- \`${line.nature}\` ${line.id} — ${line.enonce} ${tag(line, citations)}`;
  const transversal = lines.filter((line) => line.roles?.includes("*"));

  const views = new Map<string, string>();
  for (const role of ROLES) {
    const own = lines.filter((line) => line.roles?.includes(role));
    const counts = count(own);
    const ecarts = own
      .filter((line) => line.state === "partiel" || line.state === "cible")
      .sort(
        (left, right) =>
          STATES.indexOf(left.state!) - STATES.indexOf(right.state!) ||
          invariantNumber(left.id) - invariantNumber(right.id)
      );
    views.set(
      fileOf(role),
      [
        GENERATED,
        "",
        `# ${role} — invariants`,
        "",
        "[← Tous les rôles](README.md) · [Arbre des invariants](../arbre.md)",
        "",
        "⟨mode · état · tests⟩ — état : ✅ livré · ⚠️ partiel · ⏳ cible · 📐 convention ;",
        "tests : `R` runtime · `T` type · `·` aucun.",
        "",
        "| Invariants | ✅ livré | ⚠️ partiel | ⏳ cible | 📐 convention |",
        "| --- | --- | --- | --- | --- |",
        `| ${own.length} | ${counts.livre} | ${counts.partiel} | ${counts.cible} | ${counts.convention} |`,
        "",
        "## Écarts",
        "",
        ...(ecarts.length
          ? ecarts.flatMap((line) => [
            item(line),
            ...(remarks.get(line.id) ?? []).map((remark) => `  > ${remark}`)
          ])
          : ["*Aucun écart.*"]),
        "",
        "## Invariants par principe",
        "",
        ...principles.flatMap((principle) => {
          const ofPrinciple = own.filter((line) => principeOf(line) === principle.id);
          return ofPrinciple.length
            ? [`### ${principle.id} — ${principle.titre}`, "", ...ofPrinciple.map(item), ""]
            : [];
        }),
        "## Règles transversales",
        "",
        ...transversal.map(item),
        ""
      ].join("\n")
    );
  }
  views.set(
    "README.md",
    [
      GENERATED,
      "",
      "# Invariants par rôle",
      "",
      "Vues générées depuis le registre (`docs/invariants/P*.yaml`, champ `roles`) —",
      "[arbre complet](../arbre.md). Un invariant peut concerner plusieurs rôles.",
      "",
      "| Rôle | Invariants | ✅ livré | ⚠️ partiel | ⏳ cible | 📐 convention |",
      "| --- | --- | --- | --- | --- | --- |",
      ...ROLES.map((role) => {
        const own = lines.filter((line) => line.roles?.includes(role));
        const counts = count(own);
        return `| [${role}](${
          fileOf(role)
        }) | ${own.length} | ${counts.livre} | ${counts.partiel} | ${counts.cible} | ${counts.convention} |`;
      }),
      "",
      `Règles transversales (\`*\`, reprises dans chaque vue) : ${
        transversal.map((line) => line.id).join(", ")
      }.`,
      ""
    ].join("\n")
  );
  return views;
}
