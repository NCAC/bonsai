import { MODES, NATURES, ROLES, STATES } from "./invariants.constants";
import { TCitation, TLine, TPrinciple, TReport } from "./invariants.types";

/**
 * Checks the schema of the registry: identifiers and aliases unique, known
 * parents, nature, roles, mode and state among the admitted values.
 */
export function validateSchema(
  principles: TPrinciple[],
  { lines, report }: { lines: TLine[]; report: TReport }
): void {
  const { errors, warnings } = report;
  const ids = new Set<string>(principles.map((principle) => principle.id));
  for (const line of lines) {
    if (!/^I\d+$/.test(line.id)) errors.push(`${line.id} : identifiant invalide`);
    if (ids.has(line.id)) errors.push(`${line.id} : doublon`);
    ids.add(line.id);
  }
  for (const line of lines) {
    for (const alias of line.alias ?? []) {
      if (!/^I\d+$/.test(alias)) errors.push(`${line.id} : alias invalide "${alias}"`);
      if (ids.has(alias)) {
        errors.push(
          `${line.id} : alias ${alias} entre en collision avec un identifiant existant`
        );
      }
      ids.add(alias);
    }
  }
  for (const line of lines) {
    const at = `${line.id} :`;
    if (!NATURES.includes(line.nature)) {
      errors.push(`${at} nature invalide "${line.nature}"`);
    }
    if (!line.parents?.length) errors.push(`${at} aucun parent`);
    for (const parent of line.parents ?? []) {
      if (!ids.has(parent)) errors.push(`${at} parent inconnu ${parent}`);
    }
    if (!line.enonce) errors.push(`${at} énoncé manquant`);
    if (!line.roles?.length) errors.push(`${at} aucun rôle`);
    else if (line.roles.includes("*") && line.roles.length > 1) {
      errors.push(`${at} "*" ne se combine pas avec d'autres rôles`);
    }
    for (const role of line.roles ?? []) {
      if (role !== "*" && !(ROLES as readonly string[]).includes(role)) {
        errors.push(`${at} rôle inconnu "${role}"`);
      }
    }
    if (line.nature === "D" && !line.why) errors.push(`${at} décision sans "pourquoi"`);
    if (line.why?.startsWith("À compléter")) {
      warnings.push(`${at} "pourquoi" à compléter`);
    }
    if (line.mode !== null && !MODES.includes(line.mode)) {
      errors.push(`${at} mode invalide "${line.mode}"`);
    }
    if (line.state !== null && !STATES.includes(line.state)) {
      errors.push(`${at} état invalide "${line.state}"`);
    }
    if (line.mode === null || line.state === null) {
      warnings.push(`${at} mode/état non qualifiés`);
    }
  }
}

/**
 * Checks that the state of each line agrees with its proofs: a delivered
 * line is cited by a test, of the kind its mode calls for.
 */
export function validateProofs(
  lines: TLine[],
  { citations, report }: { citations: Map<string, TCitation>; report: TReport }
): void {
  for (const line of lines) {
    const citation = citations.get(line.id);
    const total = (citation?.typeTests.size ?? 0) + (citation?.runtimeTests.size ?? 0);
    if (line.state === "livre" && line.mode !== "revue" && total === 0) {
      report.errors.push(`${line.id} : déclaré livré sans aucun test qui le cite`);
    }
    if (line.state === "livre" && line.mode === "type" && !citation?.typeTests.size) {
      report.warnings.push(`${line.id} : mode "type" sans test de type`);
    }
    if (
      (line.mode === "boot" || line.mode === "run") &&
      line.state === "livre" &&
      !citation?.runtimeTests.size
    ) {
      report.warnings.push(`${line.id} : mode "${line.mode}" sans test runtime`);
    }
  }
}
