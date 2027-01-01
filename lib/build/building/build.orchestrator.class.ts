import { TFramework, TPackage } from "@build/build.types";
import { CacheStrategyFactory } from "@build/cache/build.cache-strategy-factory.class";
import { TOrganizedComponents } from "@build/initializing/build.components-registry.types";
import { Logger } from "@build/monitoring/build.logger.class";
import { existsSync } from "node:fs";
import { basename, join } from "node:path";
import { Builder } from "./build.builder.class";

/**
 * The artefact a component's build leaves on disk. A cache entry only proves the
 * sources did not change; it is trusted only while this artefact still exists, so
 * a cleaned `dist/` (`--clean`) is always rebuilt.
 */
function builtArtifact(component: TPackage, isLibrary: boolean): string {
  if (isLibrary) return join(component.distPath, basename(component.outJsFile));
  return component.isTypesOnly ? component.outDtsFile : component.outJsFile;
}

/**
 * Orchestrator: builds the components
 * in the right order and with the right strategy (parallel or sequential)
 */
export class BuildOrchestrator {
  private static instance: BuildOrchestrator;
  private logger: Logger;
  private builder: Builder;
  /**
   * Components rebuilt during this run. Each package bundle inlines its
   * dependencies, so a package whose dependency was rebuilt is rebuilt too,
   * even when its own sources are unchanged.
   */
  private rebuilt = new Set<string>();

  /**
   * Private constructor of the singleton
   */
  private constructor() {
    this.logger = Logger.me();
    this.builder = Builder.me();
  }

  /**
   * Returns the instance of the orchestrator
   */
  public static me(): BuildOrchestrator {
    if (!BuildOrchestrator.instance) {
      BuildOrchestrator.instance = new BuildOrchestrator();
    }
    return BuildOrchestrator.instance;
  }

  /**
   * Runs the whole build, in the right order
   */
  public async build(components: TOrganizedComponents): Promise<boolean> {
    try {
      this.logger.info("=== Démarrage du build complet ===");

      // 1. External libraries, in parallel
      this.logger.info("Étape 1: Build des bibliothèques externes (parallèle)");
      const librariesSuccess = await this.buildLibraries(components.libraries);
      if (!librariesSuccess) {
        this.logger.warn(
          "Des erreurs sont survenues lors du build des bibliothèques."
        );
      }

      // 2. Internal packages, in sequence
      this.logger.info("Étape 2: Build des packages internes (séquentiel)");
      const packagesSuccess = await this.buildPackages(components.packages);
      if (!packagesSuccess) {
        this.logger.warn(
          "Des erreurs sont survenues lors du build des packages."
        );
      }

      // 3. The framework, last: it depends on every other component
      this.logger.info("Étape 3: Build du framework");
      const frameworkSuccess = await this.buildFramework(components.framework);
      if (!frameworkSuccess) {
        this.logger.error("Échec du build du framework.");
        return false;
      }

      const overallSuccess = frameworkSuccess && librariesSuccess && packagesSuccess;

      if (overallSuccess) {
        this.logger.success("Build complet terminé avec succès!");
      } else {
        this.logger.warn(
          "Build complet terminé avec des avertissements ou erreurs."
        );
      }

      return overallSuccess;
    } catch (error) {
      this.logger.error("Erreur critique pendant le build:", error);
      return false;
    }
  }

  /**
   * Builds the framework, last: it depends on every other component
   */
  private async buildFramework(framework: TFramework): Promise<boolean> {
    this.logger.info(`Building framework: ${framework.packageJson.name}`);
    return await this.builder.buildFramework(framework);
  }

  /**
   * Builds the external libraries in parallel, with the cache
   */
  private async buildLibraries(libraries: TPackage[]): Promise<boolean> {
    if (libraries.length === 0) {
      this.logger.info("Aucune bibliothèque à builder.");
      return true;
    }

    this.logger.info(`Building ${libraries.length} libraries en parallèle...`);

    // Build, with the cache
    const buildPromises = libraries.map(async (library) => {
      const cache = CacheStrategyFactory.create("library");
      const target = { libraryName: library.name };
      if (existsSync(builtArtifact(library, true)) && (await cache.isValid(target))) {
        this.logger.info(
          `Cache valide pour la bibliothèque ${library.name}, build ignoré.`
        );
        await cache.read(target); // (optionnel, ici pas d'artefact à restaurer)
        // Fix: force the cache onto the disk if it does not exist yet
        await cache.write(target);
        return true;
      }
      const result = await this.builder.buildLibrary(library);
      this.rebuilt.add(library.name);
      if (result) {
        await cache.write(target);
      }
      return result;
    });

    const results = await Promise.all(buildPromises);
    const allSucceeded = results.every((result) => result === true);

    // Persist the library cache once the libraries are built
    try {
      const libraryCache = CacheStrategyFactory.create("library");
      if (typeof (libraryCache as any).saveCacheToDisk === "function") {
        await (libraryCache as any).saveCacheToDisk();
        this.logger.info(
          "[CACHE] library-cache.json sauvegardé après build des bibliothèques."
        );
      }
    } catch (error) {
      this.logger.warn(
        "[CACHE] Erreur lors de la sauvegarde du cache library-cache.json : " +
          error
      );
    }

    if (allSucceeded) {
      this.logger.success(
        "Toutes les bibliothèques ont été buildées avec succès."
      );
    } else {
      const failedCount = results.filter((result) => !result).length;
      this.logger.warn(
        `${failedCount} bibliothèque(s) n'ont pas pu être buildées correctement.`
      );
    }

    return allSucceeded;
  }

  /**
   * Builds the internal packages in sequence, with the cache
   */
  private async buildPackages(packages: TPackage[]): Promise<boolean> {
    if (packages.length === 0) {
      this.logger.info("Aucun package à builder.");
      return true;
    }

    // Sort the packages by their dependencies
    const sortedPackages = this.sortPackagesByDependencies(packages);

    this.logger.info(
      `Building ${sortedPackages.length} packages séquentiellement...`
    );

    let allSucceeded = true;

    for (let index = 0; index < sortedPackages.length; index++) {
      const packageInformation = sortedPackages[index];
      this.logger.info(
        `Building package ${index + 1}/${sortedPackages.length}: ${packageInformation.name}`
      );
      const cache = CacheStrategyFactory.create("package");
      const target = { packageRoot: packageInformation.rootPath };
      const staleDependency = packageInformation.dependencies.find((dependency) =>
        this.rebuilt.has(dependency)
      );
      if (staleDependency) {
        this.logger.info(
          `${packageInformation.name} : dépendance ${staleDependency} reconstruite, cache ignoré.`
        );
      } else if (
        existsSync(builtArtifact(packageInformation, false)) && (await cache.isValid(target))
      ) {
        this.logger.info(
          `Cache valide pour le package ${packageInformation.name}, build ignoré.`
        );
        await cache.read(target);
        continue;
      }
      const success = await this.builder.buildPackage(packageInformation);
      this.rebuilt.add(packageInformation.name);
      if (success) {
        await cache.write(target);
      } else {
        this.logger.error(`Échec du build du package ${packageInformation.name}`);
        allSucceeded = false;
      }
    }

    // Persist the package cache once the packages are built
    try {
      const packageCache = CacheStrategyFactory.create("package");
      if (typeof (packageCache as any).saveCacheToDisk === "function") {
        await (packageCache as any).saveCacheToDisk();
        this.logger.info(
          "[CACHE] cache-index.json sauvegardé après build des packages."
        );
      } else if (typeof (packageCache as any).saveCacheAsync === "function") {
        await (packageCache as any).saveCacheAsync();
        this.logger.info(
          "[CACHE] cache-index.json sauvegardé après build des packages."
        );
      }
    } catch (error) {
      this.logger.warn(
        "[CACHE] Erreur lors de la sauvegarde du cache package : " + error
      );
    }

    if (allSucceeded) {
      this.logger.success("Tous les packages ont été buildés avec succès.");
    } else {
      this.logger.warn(
        "Certains packages n'ont pas pu être buildés correctement."
      );
    }

    return allSucceeded;
  }

  /**
   * Sorts the packages by their dependencies (topological sort)
   * Packages without internal dependencies are built first
   */
  private sortPackagesByDependencies(packages: TPackage[]): TPackage[] {
    const packageMap = new Map<string, TPackage>();
    const visited = new Set<string>();
    const visiting = new Set<string>();
    const sorted: TPackage[] = [];

    // The packages, by name
    packages.forEach((packageInformation) => {
      packageMap.set(packageInformation.packageJson.name!, packageInformation);
    });

    const visit = (packageName: string): void => {
      if (visited.has(packageName)) {
        return;
      }

      if (visiting.has(packageName)) {
        this.logger.warn(
          `Dépendance circulaire détectée impliquant ${packageName}`
        );
        return;
      }

      const packageInformation = packageMap.get(packageName);
      if (!packageInformation) {
        // External or unknown dependency: ignored
        return;
      }

      visiting.add(packageName);

      // Visit every dependency of this package first
      if (packageInformation.packageJson.dependencies) {
        Object.keys(packageInformation.packageJson.dependencies).forEach((dependency) => {
          // Only the dependencies that are internal packages
          if (packageMap.has(dependency)) {
            visit(dependency);
          }
        });
      }

      visiting.delete(packageName);
      visited.add(packageName);
      sorted.push(packageInformation);
    };

    // Visit every package
    packages.forEach((packageInformation) => {
      if (packageInformation.packageJson.name) {
        visit(packageInformation.packageJson.name);
      }
    });

    this.logger.info(
      `Ordre de construction des packages: ${
        sorted
          .map((packageInformation) => packageInformation.name)
          .join(" → ")
      }`
    );
    return sorted;
  }
}

// Exporter l'instance
export const buildOrchestrator = BuildOrchestrator.me();
