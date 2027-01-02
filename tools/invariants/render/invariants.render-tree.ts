import { GENERATED, STATE_ICON } from "../invariants.constants";
import { TCitation, TLine, TRegistry } from "../invariants.types";

/** `⟨mode · état · tests⟩` tag of a line (the words of the generated page), shared by every view. */
export const tag = (line: TLine, citations: Map<string, TCitation>) => {
  const citation = citations.get(line.id);
  const citationSummary =
    [citation?.runtimeTests.size ? "R" : "", citation?.typeTests.size ? "T" : ""].filter(Boolean)
      .join(" ") ||
    "·";
  return `⟨${line.mode ?? "—"} · ${
    line.state ? STATE_ICON[line.state] : "∅"
  } · ${citationSummary}⟩`;
};

/**
 * Renders `arbre.md`: each principle, then its lines nested by principal
 * parent, with the lines attached to it as second parent.
 */
export function renderTree(
  { principles, branches, lines }: TRegistry,
  citations: Map<string, TCitation>
): string {
  const children = (id: string) => lines.filter((line) => line.parents[0] === id);
  const render = (id: string, depth: number): string[] =>
    children(id).flatMap((line) => [
      `${"  ".repeat(depth)}- \`${line.nature}\` ${
        [line.id, ...(line.alias ?? [])].join(" = ")
      } — ${line.enonce}` +
      line.parents
        .slice(1)
        .map((parent) => ` ↔ ${parent}`)
        .join("") +
      ` ${tag(line, citations)}`,
      ...render(line.id, depth + 1)
    ]);

  const secondary = (id: string) =>
    lines.filter((line) => line.parents.slice(1).includes(id)).map((line) => line.id);

  const migrated = new Set(branches.map((branchFile) => branchFile.replace(".yaml", "")));
  return [
    GENERATED,
    "",
    "# Arbre des invariants",
    "",
    "⟨mode · état · tests⟩ — état : ✅ livré · ⚠️ partiel · ⏳ cible · 📐 convention · ∅ non qualifié ;",
    "tests : `R` runtime · `T` type · `·` aucun (détection automatique des citations).",
    "",
    ...principles.flatMap((principle) => [
      `## ${principle.id} — ${principle.titre}${principle.meta ? " *(méta-principe)*" : ""}`,
      "",
      `**${principle.enonce}**`,
      "",
      ...(principle["question-ouverte"] ? [`> ❓ ${principle["question-ouverte"]}`, ""] : []),
      ...(migrated.has(principle.id)
        ? render(principle.id, 0)
        : ["*Branche non encore migrée.*"]),
      ...(secondary(principle.id).length
        ? ["", `*Rattachés en second parent :* ${secondary(principle.id).join(", ")}`]
        : []),
      ""
    ])
  ].join("\n");
}
