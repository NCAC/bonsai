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
 * Builder: builds the components, one bundle each
 */
export class Builder {
  private static instance: Builder;
  private logger: Logger;
  private buildOptions: BuildOptions;
  private pathManager: PathManager = PathManager.me();
  private watchers: Map<string, { close: () => Promise<void> }> = new Map();

  /**
   * Private constructor of the singleton
   */
  private constructor() {
    this.logger = Logger.me();
    this.buildOptions = BuildOptions.me();
  }

  /**
   * Returns the instance of the builder
   */
  public static me(): Builder {
    if (!Builder.instance) {
      Builder.instance = new Builder();
    }
    return Builder.instance;
  }

  /**
   * Builds an external library
   * Generates a JS and DTS bundle, isolated in an IIFE, with every feature exported flat
   */
  public async buildLibrary(component: TPackage): Promise<boolean> {
    const componentName = component.name;
    this.logger.info(`Building library: ${componentName}`);

    try {
      // Empty the output folder, if asked
      if (this.buildOptions.all.clean) {
        await cleanOutputDirectory(component.distPath);
      }

      // Make sure the output folder exists
      await ensureOutputDirectoryExists(component.outJsFile);

      // The Rollup configuration — JavaScript pass only (ES format)
      // The DTS pass runs once, for everything, in buildFramework (ADR-29)
      const jsRollupConfig = createComponentJsRollupConfig(component, {
        rootPath: this.pathManager.rootPath,
        // The dist path and the file name, without a "dist/" in the middle
        file: join(component.distPath, component.outJsFile.split("/").pop() || ""),
        importHelpers: true
      });

      // Build the JavaScript
      this.logger.info(`Generating the JavaScript bundle of ${componentName}...`);
      const jsBundle = await rollup(jsRollupConfig);
      await jsBundle.write(jsRollupConfig.output as any);
      await jsBundle.close();

      this.logger.success(`Library ${componentName} built successfully`);
      return true;
    } catch (error) {
      this.logger.error(
        `Error while building the library ${componentName}:`,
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
      // Empty the output folder, if asked
      if (this.buildOptions.all.clean) {
        await cleanOutputDirectory(component.distPath);
      }

      // Make sure the output folder exists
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
        `Error while building the types-only package ${componentName}:`,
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

      // Empty the output folder, if asked
      if (this.buildOptions.all.clean) {
        await cleanOutputDirectory(component.distPath);
      }

      // Make sure the output folder exists
      await ensureOutputDirectoryExists(component.outJsFile);

      // The Rollup configuration of the JavaScript bundle
      const jsRollupConfig = createComponentJsRollupConfig(component, {
        rootPath: this.pathManager.rootPath,
        file: component.outJsFile,
        importHelpers: false
      });

      // Build the JavaScript
      this.logger.info(`Generating the bundle of ${componentName}...`);
      const bundle = await rollup(jsRollupConfig);
      await bundle.write(jsRollupConfig.output as any);
      await bundle.close();

      this.logger.success(`Package ${componentName} built successfully`);
      return true;
    } catch (error) {
      this.logger.error(
        `Error while building the package ${componentName}:`,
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
          `JavaScript pass — generating the ESM bundle (${
            dev ? "development" : "production"
          }) of ${frameworkName}...`
        );
        const jsBundle = await rollup(jsRollupConfig);
        await jsBundle.write(jsRollupConfig.output as any);
        await jsBundle.close();
        this.logger.success(`JavaScript pass done — ${file}`);
      }

      // ── Pass 2: DTS — bundle of the TypeScript declarations ──
      this.logger.info("DTS pass — bundling the TypeScript declarations...");
      await buildFrameworkDts(framework);
      this.logger.success(`DTS pass done — ${framework.outDtsFile}`);

      this.logger.success(`Framework ${frameworkName} built successfully`);
      return true;
    } catch (error) {
      this.logger.error(
        `Error while building the framework ${frameworkName}:`,
        error
      );
      return false;
    }
  }
}

// Exporter l'instance
export const builder = Builder.me();
