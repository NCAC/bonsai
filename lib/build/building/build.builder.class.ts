import { TFramework, TPackage } from "@build/build.types";
import { PathManager } from "@build/core/build.path-manager.class";
import { Logger } from "@build/monitoring/build.logger.class";
import { BuildOptions } from "@lib/build/initializing/build.options.class";
import fs from "fs-extra";
import { join } from "node:path";
import { rollup } from "rollup";
import { buildFrameworkDts } from "./build.framework-dts";
import {
  createComponentJsRollupConfig,
  createFrameworkJsRollupConfig
} from "./build.js-rollup-config";
import { cleanOutputDirectory, ensureOutputDirectoryExists } from "./build.output-directory";

/**
 * Classe principale pour le build des composants
 */
export class Builder {
  private static instance: Builder;
  private logger: Logger;
  private buildOptions: BuildOptions;
  private pathManager: PathManager = PathManager.me();
  private watchers: Map<string, { close: () => Promise<void> }> = new Map();

  /**
   * Constructeur privé pour le singleton
   */
  private constructor() {
    this.logger = Logger.me();
    this.buildOptions = BuildOptions.me();
  }

  /**
   * Obtenir l'instance du builder
   */
  public static me(): Builder {
    if (!Builder.instance) {
      Builder.instance = new Builder();
    }
    return Builder.instance;
  }

  /**
   * Construire une bibliothèque externe
   * Génère un bundle JS et DTS isolé dans une IIFE avec toutes les fonctionnalités exportées à plat
   */
  public async buildLibrary(component: TPackage): Promise<boolean> {
    const componentName = component.name;
    this.logger.info(`Building library: ${componentName}`);

    try {
      // Nettoyer le dossier de sortie si demandé
      if (this.buildOptions.all.clean) {
        await cleanOutputDirectory(component.distPath);
      }

      // S'assurer que le dossier de sortie existe
      await ensureOutputDirectoryExists(component.outJsFile);

      // Créer la configuration Rollup — passe JS uniquement (format ES)
      // La passe DTS est effectuée globalement dans buildFramework (ADR-29)
      const jsRollupConfig = createComponentJsRollupConfig(component, {
        rootPath: this.pathManager.rootPath,
        // Utiliser le chemin dist + nom de fichier sans le "dist/" au milieu
        file: join(component.distPath, component.outJsFile.split("/").pop() || ""),
        importHelpers: true
      });

      // Effectuer le build JS
      this.logger.info(`Génération du bundle JS pour ${componentName}...`);
      const jsBundle = await rollup(jsRollupConfig);
      await jsBundle.write(jsRollupConfig.output as any);
      await jsBundle.close();

      this.logger.success(`Library ${componentName} built successfully`);
      return true;
    } catch (error) {
      this.logger.error(
        `Erreur lors du build de la library ${componentName}:`,
        error
      );
      return false;
    }
  }

  /**
   * Build a types-only package (no JavaScript compilation needed)
   * Simply copies existing .d.ts files to the dist folder
   */
  public async buildTypesOnlyPackage(component: TPackage): Promise<boolean> {
    const componentName = component.name;
    this.logger.info(`📝 Building types-only package: ${componentName}`);

    try {
      // Nettoyer le dossier de sortie si demandé
      if (this.buildOptions.all.clean) {
        await cleanOutputDirectory(component.distPath);
      }

      // S'assurer que le dossier de sortie existe
      await ensureOutputDirectoryExists(component.outDtsFile);

      // For types-only packages, we need to copy the existing index.d.ts
      // The package should already have a properly structured index.d.ts file
      const sourceIndexDts = join(component.rootPath, "index.d.ts");
      const targetIndexDts = component.outDtsFile;

      try {
        // Check if the source index.d.ts exists
        await fs.access(sourceIndexDts);

        // Copy the index.d.ts file to the dist folder
        await fs.copyFile(sourceIndexDts, targetIndexDts);

        this.logger.success(
          `📄 Types file copied: ${sourceIndexDts} → ${targetIndexDts}`
        );
      } catch (copyError) {
        this.logger.error(
          `Failed to copy types file from ${sourceIndexDts} to ${targetIndexDts}:`,
          copyError
        );
        return false;
      }

      // Also copy any additional .d.ts files from src/ if they exist
      const sourceDirectory = component.sourcePath;
      try {
        await fs.access(sourceDirectory);
        const sourceFiles = await fs.readdir(sourceDirectory, { withFileTypes: true });

        for (const file of sourceFiles) {
          if (file.isFile() && file.name.endsWith(".d.ts")) {
            const sourcePath = join(sourceDirectory, file.name);
            const targetPath = join(component.distPath, file.name);

            await fs.copyFile(sourcePath, targetPath);
            this.logger.debug(`📄 Additional types file copied: ${file.name}`);
          }
        }
      } catch {
        // src folder might not exist or be accessible, which is fine for types-only packages
        this.logger.debug(
          `No src folder found for types-only package ${componentName}, which is normal`
        );
      }

      this.logger.success(
        `✅ Types-only package ${componentName} processed successfully`
      );
      return true;
    } catch (error) {
      this.logger.error(
        `Erreur lors du build du package types-only ${componentName}:`,
        error
      );
      return false;
    }
  }

  public async buildPackage(component: TPackage): Promise<boolean> {
    const componentName = component.name;
    this.logger.info(`Building package: ${componentName}`);

    try {
      // Check if this is a types-only package
      if (component.isTypesOnly) {
        return await this.buildTypesOnlyPackage(component);
      }

      // Nettoyer le dossier de sortie si demandé
      if (this.buildOptions.all.clean) {
        await cleanOutputDirectory(component.distPath);
      }

      // S'assurer que le dossier de sortie existe
      await ensureOutputDirectoryExists(component.outJsFile);

      // Créer la configuration Rollup pour le bundle JS
      const jsRollupConfig = createComponentJsRollupConfig(component, {
        rootPath: this.pathManager.rootPath,
        file: component.outJsFile,
        importHelpers: false
      });

      // Effectuer le build JS
      this.logger.info(`Génération du bundle pour ${componentName}...`);
      const bundle = await rollup(jsRollupConfig);
      await bundle.write(jsRollupConfig.output as any);
      await bundle.close();

      this.logger.success(`Package ${componentName} built successfully`);
      return true;
    } catch (error) {
      this.logger.error(
        `Erreur lors du build du package ${componentName}:`,
        error
      );
      return false;
    }
  }

  public async buildFramework(framework: TFramework): Promise<boolean> {
    const frameworkName = framework.packageJson.name || "bonsai";
    this.logger.info(`Building framework: ${frameworkName}`);

    try {
      if (this.buildOptions.all.clean) {
        await cleanOutputDirectory(framework.distPath);
      }

      await ensureOutputDirectoryExists(framework.outJsFile);

      // ── Passe 1 : JS — bundles ESM (ADR-29), development then production (ADR-06) ──
      const prodJsFile = framework.outJsFile.replace(/\.js$/, ".prod.js");
      for (
        const { dev, file } of [
          { dev: true, file: framework.outJsFile },
          { dev: false, file: prodJsFile }
        ]
      ) {
        const jsRollupConfig = createFrameworkJsRollupConfig(framework, {
          rootPath: this.pathManager.rootPath,
          file,
          dev
        });

        this.logger.info(
          `Passe JS — Génération du bundle ESM ${
            dev ? "de développement" : "de production"
          } pour ${frameworkName}...`
        );
        const jsBundle = await rollup(jsRollupConfig);
        await jsBundle.write(jsRollupConfig.output as any);
        await jsBundle.close();
        this.logger.success(`Passe JS terminée — ${file}`);
      }

      // ── Passe 2 : DTS — bundle des déclarations TypeScript ──
      this.logger.info("Passe DTS — Bundling des déclarations TypeScript...");
      await buildFrameworkDts(framework);
      this.logger.success(`Passe DTS terminée — ${framework.outDtsFile}`);

      this.logger.success(`Framework ${frameworkName} built successfully`);
      return true;
    } catch (error) {
      this.logger.error(
        `Erreur lors du build du framework ${frameworkName}:`,
        error
      );
      return false;
    }
  }
}

// Exporter l'instance
export const builder = Builder.me();
