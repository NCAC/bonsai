/**
 * Informative check — ADRs that are candidates for the status `🔵 Tested` (ADR-32).
 *
 * For each `🟢 Accepted` ADR whose line `Invariants impactés` is not empty:
 *   - extracts the IDs `I<N>` of that line
 *   - checks that each ID is cited by the convention `[I<N>]` in at least one
 *     file under `tests/`
 *   - reports the ADR as a candidate for the promotion to `Tested`
 *
 * The criterion C-Sem (semantics without invariants) cannot be checked
 * mechanically — these ADRs are only listed as "manual review required".
 *
 * The criterion C-Proc (process, structure) is ignored here — by definition,
 * no promotion is expected.
 *
 * Exit code: always 0 (an informative script, never blocking).
 *
 * Usage : `npx tsx lib/adr-tested-status.cli.ts`
 *
 * @see ADR-32 — the status `Tested` as a gate of architectural proof
 */

import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const ROOT = resolve(dirname(__filename), "..");
const ADR_DIRECTORY = join(
  ROOT,
  "docs",
  "adr"
);
const TESTS_DIRECTORY = join(ROOT, "tests");

type AdrInformation = {
  id: string; // "0042"
  file: string; // "ADR-14-...md"
  status: "Proposed" | "Accepted" | "Tested" | "Suspended" | "Superseded" | "Unknown";
  invariants: number[];
  hasInvariantsLine: boolean;
  /** Line `Livré` marked ⏳ or ⚠️ — the ADR cannot be promoted to `Tested`. */
  notDelivered: boolean;
};

// ─── Parsing ADR ─────────────────────────────────────────────────────────────

/**
 * Expands a textual description of invariants into a list of IDs.
 * Recognizes:
 *   - single tokens: `I82`
 *   - ranges written in French: `I68 à I72` → [I68, I69, I70, I71, I72]
 *   - ranges with dashes: `I68-I72` or `I68–I72` → the same
 */
function expandInvariantList(raw: string): number[] {
  const ids = new Set<number>();
  // Match the ranges first: `I<N>` separated by "à", "-", "–", then `I<M>`
  const rangePattern = /I(\d+)\s*(?:à|-|–|—)\s*I(\d+)/g;
  const rangeMatches: [number, number][] = [];
  for (const match of raw.matchAll(rangePattern)) {
    const start = parseInt(match[1], 10);
    const end = parseInt(match[2], 10);
    if (end >= start && end - start < 100) {
      for (let identifier = start; identifier <= end; identifier++) ids.add(identifier);
      rangeMatches.push([start, end]);
    }
  }
  // Then the single tokens (without interfering with the ranges already captured)
  const consumed = raw.replace(rangePattern, " ");
  for (const match of consumed.matchAll(/I(\d+)/g)) {
    ids.add(parseInt(match[1], 10));
  }
  return [...ids].sort((left, right) => left - right);
}

function readAllAdrs(): AdrInformation[] {
  const files = readdirSync(ADR_DIRECTORY).filter(
    (fileName) => /^ADR-(\d{4}|\d{2})-.+\.md$/.test(fileName)
  );

  return files.map((file) => {
    const content = readFileSync(join(ADR_DIRECTORY, file), "utf-8");
    const id = file.match(/^ADR-(\d{4}|\d{2})/)![1];

    const statusLine = content.match(/\*\*Statut\*\*\s*\|\s*([^\n|]+)\|?/);
    const rawStatus = statusLine ? statusLine[1].trim() : "";
    const status: AdrInformation["status"] = rawStatus.includes("Tested")
      ? "Tested"
      : rawStatus.includes("Accepted")
      ? "Accepted"
      : rawStatus.includes("Proposed")
      ? "Proposed"
      : rawStatus.includes("Suspended")
      ? "Suspended"
      : rawStatus.includes("Superseded")
      ? "Superseded"
      : "Unknown";

    const invariantLine = content.match(/\*\*Invariants impactés\*\*\s*\|\s*([^\n]+)/);
    const rawInvariant = invariantLine ? invariantLine[1].replace(/\|\s*$/, "").trim() : "";
    const hasInvariantsLine = rawInvariant !== "" && rawInvariant !== "—";
    const invariants = hasInvariantsLine ? expandInvariantList(rawInvariant) : [];

    const deliveredLine = content.match(/\*\*Livré\*\*\s*\|\s*([^\n]+)/);
    const notDelivered = deliveredLine !== null && /⏳|⚠️/.test(deliveredLine[1].split("·")[0]);

    return { id, file, status, invariants, hasInvariantsLine, notDelivered };
  });
}

// ─── Scan of the tests ───────────────────────────────────────────────────────

function readAllTestContent(): string {
  const collected: string[] = [];
  function walk(directory: string) {
    for (const entry of readdirSync(directory)) {
      const path = join(directory, entry);
      const stats = statSync(path);
      if (stats.isDirectory()) walk(path);
      else if (/\.(ts|tsx|js|jsx)$/.test(entry)) collected.push(readFileSync(path, "utf-8"));
    }
  }
  try {
    walk(TESTS_DIRECTORY);
  } catch {
    return "";
  }
  return collected.join("\n");
}

// ─── Check ───────────────────────────────────────────────────────────────────

function findCitedInvariants(testContent: string): Set<number> {
  const cited = new Set<number>();
  // Convention of ADR-32 — a bare `I<N>` with a word boundary, or `[I<N>]`
  for (const match of testContent.matchAll(/\bI(\d+)\b/g)) {
    cited.add(parseInt(match[1], 10));
  }
  return cited;
}

// ─── Rapport ─────────────────────────────────────────────────────────────────

function main(): void {
  const adrs = readAllAdrs();
  const tests = readAllTestContent();
  const cited = findCitedInvariants(tests);

  const candidates: AdrInformation[] = [];
  const partial: { adr: AdrInformation; missing: number[] }[] = [];
  const uncovered: AdrInformation[] = [];
  const tested: AdrInformation[] = adrs.filter((adr) => adr.status === "Tested");

  for (const adr of adrs) {
    if (adr.status !== "Accepted") continue;
    if (adr.notDelivered) continue; // pas encore livré — promotion sans objet
    if (!adr.hasInvariantsLine || adr.invariants.length === 0) continue; // C-Sem / C-Proc — review manuelle

    const missing = adr.invariants.filter((invariant) => !cited.has(invariant));
    if (missing.length === 0) candidates.push(adr);
    else if (missing.length < adr.invariants.length) partial.push({ adr, missing });
    else uncovered.push(adr);
  }

  const lines: string[] = [];
  lines.push("📋 ADR Tested status check (ADR-32)");
  lines.push("");

  if (candidates.length > 0) {
    lines.push(`🔵 ${candidates.length} ADR(s) candidat(s) à la promotion Accepted → Tested :`);
    for (const adr of candidates) {
      lines.push(
        `   ADR-${adr.id} — invariants prouvés : [I${adr.invariants.join(", I")}]`
      );
    }
    lines.push("");
  }

  if (partial.length > 0) {
    lines.push(`⚠️  ${partial.length} ADR(s) avec couverture partielle :`);
    for (const { adr, missing } of partial) {
      lines.push(
        `   ADR-${adr.id} — manquants : [I${missing.join(", I")}]`
      );
    }
    lines.push("");
  }

  if (uncovered.length > 0) {
    lines.push(`❌ ${uncovered.length} ADR(s) sans citation d'aucun de leurs invariants :`);
    for (const adr of uncovered) {
      lines.push(
        `   ADR-${adr.id} — invariants : [I${adr.invariants.join(", I")}]`
      );
    }
    lines.push("");
  }

  if (tested.length > 0) {
    lines.push(`🔵 ${tested.length} ADR(s) déjà Tested.`);
  }

  if (candidates.length === 0 && partial.length === 0 && uncovered.length === 0) {
    lines.push("✅ Aucun ADR Accepted avec invariants impactés en attente de promotion.");
  }

  console.log(lines.join("\n"));

  // Always exit 0 — a purely informative script (see ADR-32).
  process.exit(0);
}

main();
