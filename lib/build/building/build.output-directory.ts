import { Logger } from "@build/monitoring/build.logger.class";
import fs from "fs-extra";
import { dirname, join } from "node:path";

/**
 * Empties a component's output directory, creating it if needed.
 * Errors are logged, never thrown: a failed clean does not stop the build.
 */
export async function cleanOutputDirectory(path: string): Promise<void> {
  const logger = Logger.me();
  try {
    await fs.mkdir(path, { recursive: true });
    const files = await fs.readdir(path);

    for (const file of files) {
      const filePath = join(path, file);
      const stat = await fs.stat(filePath);

      if (stat.isDirectory()) {
        await cleanOutputDirectory(filePath);
        await fs.rmdir(filePath);
      } else {
        await fs.unlink(filePath);
      }
    }

    logger.debug(`Dossier nettoyé: ${path}`);
  } catch (error) {
    logger.error(`Erreur lors du nettoyage de ${path}:`, error);
  }
}

/**
 * Creates the directory that will hold an output file.
 */
export async function ensureOutputDirectoryExists(path: string): Promise<void> {
  try {
    await fs.mkdir(dirname(path), { recursive: true });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EEXIST") {
      throw error;
    }
  }
}
