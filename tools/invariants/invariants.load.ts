import yaml from "js-yaml";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { TLine, TPrinciple, TRawLine, TRegistry, TReport } from "./invariants.types";

const RAW_KEYS: ReadonlyArray<keyof TRawLine> = [
  "id",
  "nature",
  "parents",
  "roles",
  "alias",
  "enonce",
  "pourquoi",
  "mode",
  "etat",
  "preuves"
];

const toLine = (raw: TRawLine, { file, report }: { file: string; report: TReport }): TLine => {
  for (const key of Object.keys(raw)) {
    if (!RAW_KEYS.includes(key as keyof TRawLine)) {
      report.errors.push(`${raw.id ?? "?"} (${file}) : clé inconnue "${key}"`);
    }
  }
  return {
    id: raw.id,
    nature: raw.nature,
    parents: raw.parents,
    roles: raw.roles,
    alias: raw.alias,
    enonce: raw.enonce,
    why: raw.pourquoi,
    mode: raw.mode,
    state: raw.etat,
    proofs: raw.preuves
  };
};

/**
 * Reads `principes.yaml` and the `P*.yaml` branches of a registry directory.
 * An unknown key in a record is reported as an error.
 */
export function loadRegistry(directory: string, report: TReport): TRegistry {
  const principles = yaml.load(
    readFileSync(join(directory, "principes.yaml"), "utf8")
  ) as TPrinciple[];
  const branches = readdirSync(directory)
    .filter((branchFile) => /^P\d+\.yaml$/.test(branchFile))
    .sort((left, right) => parseInt(left.slice(1)) - parseInt(right.slice(1)));

  const lines: TLine[] = branches.flatMap((branchFile) =>
    ((yaml.load(readFileSync(join(directory, branchFile), "utf8")) as TRawLine[]) ?? []).map(
      (raw) => toLine(raw, { file: branchFile, report })
    )
  );

  const remarks = new Map<string, string[]>();
  for (const branchFile of branches) {
    let id: string | null = null;
    for (const raw of readFileSync(join(directory, branchFile), "utf8").split("\n")) {
      const match = /^- id: (I\d+)$/.exec(raw);
      if (match) id = match[1];
      else if (/^\S/.test(raw)) id = null;
      else if (id && /^\s+# ?/.test(raw)) {
        remarks.set(id, [...(remarks.get(id) ?? []), raw.replace(/^\s+# ?/, "")]);
      }
    }
  }

  return { principles, branches, lines, remarks };
}
