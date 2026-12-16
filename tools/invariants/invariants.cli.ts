/**
 * Registre des invariants — génération et contrôle.
 *
 *   pnpm invariants         régénère docs/invariants/generated/ (arbre.md et roles/*.md)
 *   pnpm invariants:check   échoue si le registre est incohérent ou si le fichier généré n'est pas à jour
 *
 * Sources : docs/invariants/principes.yaml et docs/invariants/P*.yaml.
 * Les citations `I<n>` sont détectées dans tous les fichiers *.test.ts / *.test-d.ts du dépôt.
 */
import yaml from "js-yaml";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";

const ROOT = process.cwd();
const DIRECTORY = join(ROOT, "docs/invariants");
const OUT = join(DIRECTORY, "generated/arbre.md");
const ROLES_DIRECTORY = join(DIRECTORY, "generated/roles");
const TEST_ROOTS = ["tests", "packages", "core"];
const IGNORED = new Set(["node_modules", "dist", ".git", "build"]);

const NATURES = ["E", "C", "D", "V"] as const;
const MODES = ["type", "boot", "type+boot", "run", "revue"] as const;
const STATES = ["livre", "partiel", "cible", "convention"] as const;
/** One role per package (ADR-28); "*" marks a cross-cutting rule. */
const ROLES = [
  "Application",
  "Feature",
  "Entity",
  "Channel",
  "View",
  "Behavior",
  "Composer",
  "Foundation"
] as const;
const STATE_ICON: Record<string, string> = {
  livre: "✅",
  partiel: "⚠️",
  cible: "⏳",
  convention: "📐"
};

type TPrinciple = {
  id: string;
  titre: string;
  enonce: string;
  meta?: boolean;
  "question-ouverte"?: string;
};
type TLine = {
  id: string;
  nature: (typeof NATURES)[number];
  parents: string[];
  roles?: string[];
  alias?: string[];
  enonce: string;
  why?: string;
  mode: (typeof MODES)[number] | null;
  state: (typeof STATES)[number] | null;
  proofs?: string[];
};

const errors: string[] = [];
const warnings: string[] = [];

// ---------- chargement ----------
const principles = yaml.load(
  readFileSync(join(DIRECTORY, "principes.yaml"), "utf8")
) as TPrinciple[];
const branches = readdirSync(DIRECTORY)
  .filter((branchFile) => /^P\d+\.yaml$/.test(branchFile))
  .sort((left, right) => parseInt(left.slice(1)) - parseInt(right.slice(1)));
/**
 * Shape of a record as written in `P*.yaml`. The YAML keys stay in French
 * (they are part of the documented format, see docs/guides/INVARIANTS.md);
 * the script works on `TLine`. The mapping is explicit so that a rename on
 * either side cannot silently turn a field into `undefined`.
 */
type TRawLine = {
  id: string;
  nature: TLine["nature"];
  parents: string[];
  roles?: string[];
  alias?: string[];
  enonce: string;
  pourquoi?: string;
  mode: TLine["mode"];
  etat: TLine["state"];
  preuves?: string[];
};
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

const toLine = (raw: TRawLine, file: string): TLine => {
  for (const key of Object.keys(raw)) {
    if (!RAW_KEYS.includes(key as keyof TRawLine)) {
      errors.push(`${raw.id ?? "?"} (${file}) : clé inconnue "${key}"`);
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

const lines: TLine[] = branches.flatMap((branchFile) =>
  ((yaml.load(readFileSync(join(DIRECTORY, branchFile), "utf8")) as TRawLine[]) ?? []).map(
    (raw) => toLine(raw, branchFile)
  )
);

/** YAML comments attached to each line (indented `#` lines inside its entry). */
const remarks = new Map<string, string[]>();
for (const branchFile of branches) {
  let id: string | null = null;
  for (const raw of readFileSync(join(DIRECTORY, branchFile), "utf8").split("\n")) {
    const match = /^- id: (I\d+)$/.exec(raw);
    if (match) id = match[1];
    else if (/^\S/.test(raw)) id = null;
    else if (id && /^\s+# ?/.test(raw)) {
      remarks.set(id, [...(remarks.get(id) ?? []), raw.replace(/^\s+# ?/, "")]);
    }
  }
}

// ---------- validation du schéma ----------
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

// ---------- citations dans les tests ----------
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
/** Test de type : fichier *.test-d.ts ou situé sous un dossier contenant "type". */
const isTypeTest = (file: string) =>
  /\.test-d\.tsx?$/.test(file) ||
  /(^|\/)[^/]*types?[^/]*\//.test(relative(ROOT, file));

const citations = new Map<string, { typeTests: Set<string>; runtimeTests: Set<string> }>();
for (const file of TEST_ROOTS.flatMap((testRoot) => walk(join(ROOT, testRoot)))) {
  const source = readFileSync(file, "utf8");
  for (const match of source.matchAll(/\bI(\d+)\b/g)) {
    const id = `I${match[1]}`;
    const citation = citations.get(id) ?? { typeTests: new Set(), runtimeTests: new Set() };
    citation[isTypeTest(file) ? "typeTests" : "runtimeTests"].add(relative(ROOT, file));
    citations.set(id, citation);
  }
}
// une citation d'un alias (ancien ID fusionné) compte pour la ligne canonique
for (const line of lines) {
  for (const alias of line.alias ?? []) {
    const aliasCitation = citations.get(alias);
    if (!aliasCitation) continue;
    warnings.push(
      `${alias} : alias de ${line.id} encore cité (${
        [...aliasCitation.typeTests, ...aliasCitation.runtimeTests].join(", ")
      }) — citer ${line.id}`
    );
    const citation = citations.get(line.id) ?? { typeTests: new Set(), runtimeTests: new Set() };
    aliasCitation.typeTests.forEach((file) => citation.typeTests.add(file));
    aliasCitation.runtimeTests.forEach((file) => citation.runtimeTests.add(file));
    citations.set(line.id, citation);
  }
}
// une preuve explicite (test qui prouve sans citer l'ID) compte comme une citation
for (const line of lines) {
  for (const proof of line.proofs ?? []) {
    if (!existsSync(join(ROOT, proof))) {
      errors.push(`${line.id} : preuve introuvable ${proof}`);
      continue;
    }
    const citation = citations.get(line.id) ?? { typeTests: new Set(), runtimeTests: new Set() };
    citation[isTypeTest(proof) ? "typeTests" : "runtimeTests"].add(proof);
    citations.set(line.id, citation);
  }
}

// ---------- cohérence state / proofs ----------
for (const line of lines) {
  const citation = citations.get(line.id);
  const total = (citation?.typeTests.size ?? 0) + (citation?.runtimeTests.size ?? 0);
  if (line.state === "livre" && line.mode !== "revue" && total === 0) {
    errors.push(`${line.id} : déclaré livré sans aucun test qui le cite`);
  }
  if (line.state === "livre" && line.mode === "type" && !citation?.typeTests.size) {
    warnings.push(`${line.id} : mode "type" sans test de type`);
  }
  if (
    (line.mode === "boot" || line.mode === "run") &&
    line.state === "livre" &&
    !citation?.runtimeTests.size
  ) {
    warnings.push(`${line.id} : mode "${line.mode}" sans test runtime`);
  }
}

// ---------- génération ----------
const children = (id: string) => lines.filter((line) => line.parents[0] === id);
const tag = (line: TLine) => {
  const citation = citations.get(line.id);
  const citationSummary =
    [citation?.runtimeTests.size ? "R" : "", citation?.typeTests.size ? "T" : ""].filter(Boolean)
      .join(" ") ||
    "·";
  return `⟨${line.mode ?? "—"} · ${
    line.state ? STATE_ICON[line.state] : "∅"
  } · ${citationSummary}⟩`;
};
const render = (id: string, depth: number): string[] =>
  children(id).flatMap((line) => [
    `${"  ".repeat(depth)}- \`${line.nature}\` ${
      [line.id, ...(line.alias ?? [])].join(" = ")
    } — ${line.enonce}` +
    line.parents
      .slice(1)
      .map((parent) => ` ↔ ${parent}`)
      .join("") +
    ` ${tag(line)}`,
    ...render(line.id, depth + 1)
  ]);

const secondary = (id: string) =>
  lines.filter((line) => line.parents.slice(1).includes(id)).map((line) => line.id);

const migrated = new Set(branches.map((branchFile) => branchFile.replace(".yaml", "")));
const markdown = [
  "<!-- Fichier généré par tools/invariants/invariants.cli.ts — ne pas modifier à la main. -->",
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

// ---------- vues par rôle ----------
const GENERATED =
  "<!-- Fichier généré par tools/invariants/invariants.cli.ts — ne pas modifier à la main. -->";
const byId = new Map(lines.map((line) => [line.id, line]));
/** Principle reached by following the principal parent. */
const principeOf = (line: TLine): string => {
  let parent = line.parents[0];
  while (byId.has(parent)) parent = byId.get(parent)!.parents[0];
  return parent;
};
const invariantNumber = (id: string) => parseInt(id.slice(1));
const item = (line: TLine) => `- \`${line.nature}\` ${line.id} — ${line.enonce} ${tag(line)}`;
const count = (selection: TLine[]) =>
  Object.fromEntries(
    STATES.map((state) => [state, selection.filter((line) => line.state === state).length])
  ) as Record<(typeof STATES)[number], number>;
const transversal = lines.filter((line) => line.roles?.includes("*"));
const fileOf = (role: string) => `${role.toLowerCase()}.md`;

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

// ---------- écriture / contrôle ----------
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
