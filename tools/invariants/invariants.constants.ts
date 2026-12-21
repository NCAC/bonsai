export const NATURES = ["E", "C", "D", "V"] as const;
export const MODES = ["type", "boot", "type+boot", "run", "revue"] as const;
export const STATES = ["livre", "partiel", "cible", "convention"] as const;
/** One role per package (ADR-28); "*" marks a cross-cutting rule. */
export const ROLES = [
  "Application",
  "Feature",
  "Entity",
  "Channel",
  "View",
  "Behavior",
  "Composer",
  "Foundation"
] as const;
export const STATE_ICON: Record<string, string> = {
  livre: "✅",
  partiel: "⚠️",
  cible: "⏳",
  convention: "📐"
};
/** Header of every generated file. */
export const GENERATED =
  "<!-- Fichier généré par tools/invariants/invariants.cli.ts — ne pas modifier à la main. -->";
