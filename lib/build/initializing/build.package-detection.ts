import fileSystem from "fs-extra";
import { join } from "node:path";
import { IPackageJson } from "package-json-type";

/**
 * Detect the upstream dependency name of a Bonsai wrapper.
 *
 * Priority:
 * 1. Custom field "bonsaiUpstream" in package.json (string)
 * 2. First declared dependency in "dependencies"
 * 3. Package name ("name" field)
 *
 * @param packageJson The package.json of the analyzed wrapper
 * @returns The upstream package name to track for versioning
 */
export function detectUpstreamDependency(packageJson: IPackageJson): string {
  // 1. Custom field "bonsaiUpstream" in package.json (string)
  if (
    typeof (packageJson as any).bonsaiUpstream === "string" &&
    (packageJson as any).bonsaiUpstream.trim()
  ) {
    return (packageJson as any).bonsaiUpstream.trim();
  }
  // 2. First declared dependency in "dependencies"
  if (
    packageJson.dependencies &&
    Object.keys(packageJson.dependencies).length > 0
  ) {
    return Object.keys(packageJson.dependencies)[0];
  }
  // 3. Fallback on package name
  if (packageJson.name) {
    return packageJson.name;
  }
  throw new Error(
    "Unable to detect upstream dependency of the wrapper (incomplete package.json)"
  );
}

/**
 * Detect if a package is types-only (no JavaScript code, only TypeScript declarations)
 *
 * A package is considered types-only if:
 * 1. The package.json has only "types" in exports (no "import" or "require")
 * 2. The package.json has no "main" field or main points to a .d.ts file
 * 3. The src folder contains only .d.ts files (no .ts files with actual code)
 * 4. The package.json has a "types" field pointing to an index.d.ts
 *
 * @param packagePath The absolute path to the package directory
 * @param packageJson The package.json content
 * @returns true if the package is types-only, false otherwise
 */
export async function detectTypesOnlyPackage(
  packagePath: string,
  packageJson: IPackageJson
): Promise<boolean> {
  try {
    // Check 1: exports field analysis
    if (packageJson.exports) {
      const exports = packageJson.exports as any;

      // If exports is a string, check if it points to a .d.ts file
      if (typeof exports === "string") {
        return exports.endsWith(".d.ts");
      }

      // If exports is an object, check if it only has "types" field
      if (typeof exports === "object" && exports !== null) {
        const mainExport = exports["."] || exports;
        if (typeof mainExport === "object" && mainExport !== null) {
          const hasTypes = "types" in mainExport;
          const hasImport = "import" in mainExport;
          const hasRequire = "require" in mainExport;
          const hasDefault = "default" in mainExport;

          // Types-only if it only has "types" field
          return hasTypes && !hasImport && !hasRequire && !hasDefault;
        }
      }
    }

    // Check 2: main field analysis
    if (packageJson.main) {
      // If main points to a .d.ts file, it's types-only
      if (packageJson.main.endsWith(".d.ts")) {
        return true;
      }
      // If main exists and doesn't point to .d.ts, it's not types-only
      return false;
    }

    // Check 3: types field must exist
    if (!packageJson.types) {
      return false;
    }

    // Check 4: examine src folder content
    const sourcePath = join(packagePath, "src");
    try {
      await fileSystem.access(sourcePath);
      const sourceFiles = await fileSystem.readdir(sourcePath, {
        withFileTypes: true
      });

      // Look for .ts files that are not .d.ts files
      for (const file of sourceFiles) {
        if (
          file.isFile() &&
          file.name.endsWith(".ts") &&
          !file.name.endsWith(".d.ts")
        ) {
          // Found a regular .ts file, check if it contains actual code
          const filePath = join(sourcePath, file.name);
          const content = await fileSystem.readFile(filePath, "utf-8");

          // Remove comments and whitespace
          const cleanContent = content
            .replace(/\/\*[\s\S]*?\*\//g, "") // Remove block comments
            .replace(/\/\/.*$/gm, "") // Remove line comments
            .replace(/\s+/g, " ") // Normalize whitespace
            .trim();

          // If there's substantial content beyond just type exports, it's not types-only
          if (cleanContent && !isOnlyTypeExports(cleanContent)) {
            return false;
          }
        }
      }

      return true; // Only .d.ts files or empty/export-only .ts files found
    } catch {
      // If src folder doesn't exist or can't be read, fall back to package.json analysis
      return packageJson.types !== undefined && !packageJson.main;
    }
  } catch (error) {
    // In case of any error, assume it's not types-only
    return false;
  }
}

/**
 * Checks if a TypeScript file content only contains type exports
 */
function isOnlyTypeExports(content: string): boolean {
  // Remove import statements
  const withoutImports = content.replace(
    /import\s+.*?from\s+['"][^'"]*['"];?/g,
    ""
  );

  // Check if remaining content only contains export type/interface statements
  const exportOnlyPattern = /^(export\s+(type|interface|declare)\s+.*?[;}]|\s)*$/;

  return exportOnlyPattern.test(withoutImports.trim());
}
