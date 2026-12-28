import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

/** Source files of a directory, recursively. */
function sources(directory: string): string[] {
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    if (statSync(path).isDirectory()) return sources(path);
    return name.endsWith(".ts") ? [path] : [];
  });
}

/**
 * Packages whose sources name each code as a string literal (`"CODE"`), the
 * catalogue itself excluded: the packages that raise it, for the page.
 */
export function collectRaisers(root: string, codes: ReadonlyArray<string>): Map<string, string[]> {
  const raisers = new Map(codes.map((code) => [code, new Set<string>()]));
  const packages = join(root, "packages");
  for (const name of readdirSync(packages).sort()) {
    const directory = join(
      packages,
      name,
      "src"
    );
    if (!statSync(join(packages, name)).isDirectory()) continue;
    let files: string[];
    try {
      files = sources(directory);
    } catch {
      continue; // a vendored package without sources
    }
    for (const file of files) {
      if (
        file.includes(join(
          "error",
          "src",
          "catalogue"
        ))
      ) continue;
      // Comments excluded: an example in a docblock raises nothing.
      const text = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(
        /\/\/.*$/gm,
        ""
      );
      for (const code of codes) {
        if (text.includes(`"${code}"`)) raisers.get(code)!.add(`@bonsai/${name}`);
      }
    }
  }
  return new Map([...raisers].map(([code, names]) => [code, [...names].sort()]));
}
