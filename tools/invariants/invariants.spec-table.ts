import { readFileSync } from "node:fs";
import type { TLine, TReport } from "./invariants.types";

/** Marker of a delivery state in the spec table. */
const MARKERS = { livre: "✅", partiel: "⚠️", cible: "⏳" } as const;

/**
 * The state a row of the spec table shows: the most reserved marker it
 * carries (⏳, then ⚠️, then ✅), or `null` for a row without any.
 */
function shownState(row: string): keyof typeof MARKERS | null {
  if (row.includes(MARKERS.cible)) return "cible";
  if (row.includes(MARKERS.partiel)) return "partiel";
  if (row.includes(MARKERS.livre)) return "livre";
  return null;
}

/**
 * P-S1 of the review before the v1: the state the spec table
 * (`docs/spec/reference/invariants.md`) shows for a line agrees with its
 * `etat` in the registry. A convention, without a delivery state, is not
 * compared.
 */
export function checkSpecTable(
  path: string,
  { lines, report }: { lines: ReadonlyArray<TLine>; report: TReport }
): void {
  const states = new Map(lines.map((line) => [line.id, line.state]));
  for (const row of readFileSync(path, "utf8").split("\n")) {
    const id = /^\| \*\*(I\d+)\*\*/.exec(row)?.[1];
    if (id === undefined) continue;
    const expected = states.get(id);
    const shown = shownState(row);
    if (shown === null || expected === undefined || expected === null || !(expected in MARKERS)) {
      continue;
    }
    if (shown !== expected) {
      report.errors.push(
        `${id} : la table de la spec affiche « ${shown} », le registre dit « ${expected} » (docs/spec/reference/invariants.md)`
      );
    }
  }
}
