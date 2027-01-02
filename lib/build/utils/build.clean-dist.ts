import { TOrganizedComponents } from "@build/initializing/build.components-registry.types";
import fs from "fs-extra";
import path from "path";

/**
 * Empties the dist folder of one package
 *
 * @param packagePath Absolute path of the package
 * @returns A promise resolved once the folder is emptied
 */
async function cleanPackageDist(packagePath: string): Promise<void> {
  try {
    const distPath = path.join(packagePath, "dist");

    // Does the dist folder exist?
    if (await fs.pathExists(distPath)) {
      console.log(`Emptying the folder ${distPath}`);
      // Remove the dist folder
      await fs.remove(distPath);
      // Create it again, empty
      await fs.ensureDir(distPath);
    }
  } catch (error) {
    console.error(`Error while emptying ${packagePath}/dist:`, error);
    throw error;
  }
}

/**
 * Empties the dist folders of every package and of the framework, as ComponentsAnalyzer lists them
 *
 * @param components The result of ComponentsAnalyzer.analyze()
 * @returns A promise resolved once every folder is emptied
 */
export async function cleanAllDistFromComponents(
  components: TOrganizedComponents
): Promise<void> {
  try {
    console.log("Emptying every dist folder...");

    // The framework
    if (components.framework?.rootPath) {
      await cleanPackageDist(components.framework.rootPath);
    }

    // Every package
    const cleanPromises = components.packages.map((packageInformation) =>
      cleanPackageDist(packageInformation.rootPath)
    );

    await Promise.all(cleanPromises);

    console.log("Every dist folder emptied successfully");
  } catch (error) {
    console.error("Error while emptying the dist folders:", error);
    throw error;
  }
}
