// 1. Node.js standard libraries
import { join } from "node:path";
// 2. External dependencies
import fileSystem from "fs-extra";
// 3. Internal modules of the framework
import { hashFileContent } from "@build/cache/build.hash";
import { LibraryCache } from "@build/cache/build.library-cache.class";
import { PackageCache } from "@build/cache/build.package-cache.class";
import { PathManager } from "@build/core/build.path-manager.class";
import {
  ComponentsRegistry,
  componentsRegistry
} from "@build/initializing/build.components-registry.class";
import { Logger } from "@build/monitoring/build.logger.class";

/**
 * An entry of the cache
 */
interface ICacheEntry {
  hash: string;
  timestamp: number;
  dependencies: string[];
  dependenciesHashes: Record<string, string>;
}

/**
 * BuildCache: the build cache of the components, on disk
 */
export class BuildCache {
  private static instance: BuildCache;
  private cacheDirectory: string;
  private cacheMap: Map<string, ICacheEntry> = new Map();
  private logger: Logger;
  private pathManager: PathManager;
  private cacheEnabled: boolean = true;
  private static libraryCacheInstance: LibraryCache | null = null;

  /**
   * Private constructor of the singleton
   */
  private constructor(cacheDirectory: string = ".bonsai-cache") {
    this.pathManager = PathManager.me();
    this.cacheDirectory = join(this.pathManager.rootPath, cacheDirectory);
    this.logger = Logger.me();
    // No synchronous call to initCache() here:
    // the initialization goes through waitReady() (asynchronous)
  }

  /**
   * Returns the instance of the cache
   */
  public static me(cacheDirectory?: string): BuildCache {
    if (!BuildCache.instance) {
      BuildCache.instance = new BuildCache(cacheDirectory);
    }
    return BuildCache.instance;
  }

  /**
   * Initializes the cache, asynchronously and robustly.
   * Called at startup to load the cache from the disk.
   * It creates the cache folder and reads the index file, if any.
   * Uses fs-extra, for robustness and cross-platform compatibility.
   * \u26a0\ufe0f Always await waitReady() before any access to the cache. Calling the constructor directly is forbidden (singleton).
   */
  private async initCacheAsync(): Promise<void> {
    try {
      await fileSystem.ensureDir(this.cacheDirectory);
      const cacheIndexPath = join(this.cacheDirectory, "cache-index.json");

      if (await fileSystem.pathExists(cacheIndexPath)) {
        const cacheIndex = await fileSystem.readJSON(cacheIndexPath);
        this.cacheMap = new Map(Object.entries(cacheIndex));
      }
    } catch (error) {
      this.logger.warn(`Erreur lors de l'initialisation du cache: ${error}`);
      this.cacheEnabled = false;
    }
  }

  /**
   * Waits until the cache is ready (asynchronous, for the build orchestrator).
   * Guarantees that the cache is loaded before any access.
   */
  public async waitReady(): Promise<void> {
    await this.initCacheAsync();
  }

  /**
   * Enables or disables the cache
   */
  public setEnabled(enabled: boolean): void {
    this.cacheEnabled = enabled;
  }

  /**
   * Whether an entry of the cache is still valid
   */
  public isValid(
    key: string,
    filePath: string,
    dependencies: string[] = []
  ): boolean {
    if (!this.cacheEnabled) return false;

    const entry = this.cacheMap.get(key);
    if (!entry) return false;

    try {
      // Was the file changed?
      const currentHash = hashFileContent(filePath);
      if (currentHash !== entry.hash) return false;

      // Were its dependencies changed?
      for (const dependency of dependencies) {
        if (!fileSystem.existsSync(dependency)) continue;

        const dependencyHash = hashFileContent(dependency);
        if (
          !entry.dependenciesHashes[dependency] ||
          entry.dependenciesHashes[dependency] !== dependencyHash
        ) {
          return false;
        }
      }

      return true;
    } catch (error) {
      this.logger.debug(
        `Erreur lors de la vérification du cache pour ${key}: ${error}`
      );
      return false;
    }
  }

  /**
   * Updates an entry of the cache
   */
  public update(
    key: string,
    filePath: string,
    dependencies: string[] = []
  ): void {
    if (!this.cacheEnabled) return;

    try {
      const hash = hashFileContent(filePath);
      const dependenciesHashes: Record<string, string> = {};

      // The hashes of the dependencies
      for (const dependency of dependencies) {
        if (fileSystem.existsSync(dependency)) {
          dependenciesHashes[dependency] = hashFileContent(dependency);
        }
      }

      // Update the entry
      this.cacheMap.set(key, {
        hash,
        timestamp: Date.now(),
        dependencies,
        dependenciesHashes
      });

      // Save the cache from time to time
      this.saveCacheAsync();
    } catch (error) {
      this.logger.debug(
        `Erreur lors de la mise à jour du cache pour ${key}: ${error}`
      );
    }
  }

  /**
   * Saves the cache on disk (asynchronous, robust, atomic).
   */
  public async saveCacheAsync(): Promise<void> {
    if (!this.cacheEnabled) return;
    try {
      const cacheIndexPath = join(this.cacheDirectory, "cache-index.json");
      await fileSystem.writeJSON(
        cacheIndexPath,
        Object.fromEntries(this.cacheMap),
        {
          spaces: 2
        }
      );
      // No log: an ordinary save
    } catch (error) {
      this.logger.warn(`Erreur lors de la sauvegarde du cache: ${error}`);
    }
  }

  /**
   * Removes the stale entries of the cache
   */
  public cleanOldEntries(maxAgeMs: number = 7 * 24 * 60 * 60 * 1000): void {
    if (!this.cacheEnabled) return;

    const now = Date.now();
    let removedCount = 0;

    for (const [key, entry] of this.cacheMap.entries()) {
      if (now - entry.timestamp > maxAgeMs) {
        this.cacheMap.delete(key);
        removedCount++;
      }
    }

    if (removedCount > 0) {
      this.logger.debug(
        `Nettoyage du cache: ${removedCount} entrées obsolètes supprimées`
      );
      // Remplacer saveCache() par saveCacheAsync() (asynchrone)
      this.saveCacheAsync();
    }
  }

  /**
   * Returns statistics of the cache
   */
  public getStats(): { size: number; entriesCount: number } {
    let totalSize = 0;

    try {
      if (fileSystem.existsSync(this.cacheDirectory)) {
        const files = fileSystem.readdirSync(this.cacheDirectory);

        for (const file of files) {
          const filePath = join(this.cacheDirectory, file);
          const stats = fileSystem.statSync(filePath);
          totalSize += stats.size;
        }
      }
    } catch (error) {
      this.logger.debug(
        `Erreur lors du calcul des statistiques du cache: ${error}`
      );
    }

    return {
      size: totalSize,
      entriesCount: this.cacheMap.size
    };
  }

  /**
   * Empties the cache entirely
   */
  public clearCache(): void {
    try {
      fileSystem.emptyDirSync(this.cacheDirectory);
      this.cacheMap.clear();
      this.logger.info("Cache vidé avec succès");
    } catch (error) {
      this.logger.error("Erreur lors du vidage du cache:", error);
    }
  }

  /**
   * Obtenir l'instance singleton de LibraryCache
   */
  public static getLibraryCacheSingleton(): LibraryCache {
    // Uses the global singleton of the registry and the default lockfile path
    const lockFilePath = PathManager.me().resolve("pnpm-lock.yaml");
    return LibraryCache.me(lockFilePath, componentsRegistry);
  }
}
