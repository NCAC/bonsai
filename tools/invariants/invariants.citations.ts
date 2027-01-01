import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { TCitation, TLine, TReport } from "./invariants.types";

const TEST_ROOTS = ["tests", "packages", "core"];
const IGNORED = new Set(["node_modules", "dist", ".git", "build"]);

function walk(directory: string, collected: string[] = []): string[] {
  if (!existsSync(directory)) return collected;
  for (const entry of readdirSync(directory)) {
    if (IGNORED.has(entry)) continue;
    const entryPath = join(directory, entry);
    if (statSync(entryPath).isDirectory()) walk(entryPath, collected);
    else if (/\.test(-d)?\.tsx?$/.test(entry)) collected.push(entryPath);
  }
  return collected;
}

/** Type test: a *.test-d.ts file, or one under a folder whose name contains "type". */
const isTypeTest = (file: string, root: string) =>
  /\.test-d\.tsx?$/.test(file) ||
  /(^|\/)[^/]*types?[^/]*\//.test(relative(root, file));

const citationOf = (citations: Map<string, TCitation>, id: string): TCitation =>
  citations.get(id) ?? { typeTests: new Set(), runtimeTests: new Set() };

/**
 * Collects the citations `I<n>` of every test file under the test roots.
 * A citation of an alias counts for its canonical line (with a warning), and
 * an explicit proof counts as a citation; a missing proof is an error.
 */
export function collectCitations(
  root: string,
  { lines, report }: { lines: TLine[]; report: TReport }
): Map<string, TCitation> {
  const citations = new Map<string, TCitation>();
  for (const file of TEST_ROOTS.flatMap((testRoot) => walk(join(root, testRoot)))) {
    const source = readFileSync(file, "utf8");
    for (const match of source.matchAll(/\bI(\d+)\b/g)) {
      const id = `I${match[1]}`;
      const citation = citationOf(citations, id);
      citation[isTypeTest(file, root) ? "typeTests" : "runtimeTests"].add(relative(root, file));
      citations.set(id, citation);
    }
  }
  // a citation of an alias (a former, merged ID) counts for the canonical line
  for (const line of lines) {
    for (const alias of line.alias ?? []) {
      const aliasCitation = citations.get(alias);
      if (!aliasCitation) continue;
      report.warnings.push(
        `${alias} : alias de ${line.id} encore cité (${
          [...aliasCitation.typeTests, ...aliasCitation.runtimeTests].join(", ")
        }) — citer ${line.id}`
      );
      const citation = citationOf(citations, line.id);
      aliasCitation.typeTests.forEach((file) => citation.typeTests.add(file));
      aliasCitation.runtimeTests.forEach((file) => citation.runtimeTests.add(file));
      citations.set(line.id, citation);
    }
  }
  // an explicit proof (a test that proves without citing the ID) counts as a citation
  for (const line of lines) {
    for (const proof of line.proofs ?? []) {
      if (!existsSync(join(root, proof))) {
        report.errors.push(`${line.id} : preuve introuvable ${proof}`);
        continue;
      }
      const citation = citationOf(citations, line.id);
      citation[isTypeTest(proof, root) ? "typeTests" : "runtimeTests"].add(proof);
      citations.set(line.id, citation);
    }
  }
  return citations;
}
