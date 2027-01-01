import { PathManager } from "@build/core/build.path-manager.class";
import { Logger } from "@build/monitoring/build.logger.class";
import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import { join } from "node:path";

/**
 * An entry of the cache
 */
type TCacheEntry = {
  hash: string;
  timestamp: number;
};

/**
 * FileCache: the build cache, so that unchanged files are not built again
 */
export class BuildCache {
  private static instance: BuildCache;
  private cachePath: string;
  private cache: Map<string, TCacheEntry> = new Map();
  private logger: Logger;
  private pathManager: PathManager;
  private initialized = false;

  /**
   * Private constructor of the singleton
   */
  private constructor() {
    this.logger = Logger.me();
    this.pathManager = PathManager.me();
    this.cachePath = join(
      this.pathManager.rootPath,
      ".bonsai-cache",
      "build-cache.json"
    );
  }

  /**
   * Returns the instance of the cache
   */
  public static me(): BuildCache {
    if (!BuildCache.instance) {
      BuildCache.instance = new BuildCache();
    }
    return BuildCache.instance;
  }

  /**
   * Initializes the cache
   */
  public async initialize(clearCache = false): Promise<void> {
    if (this.initialized && !clearCache) return;

    try {
      // Create the cache folder if it does not exist
      await fs.mkdir(join(this.pathManager.rootPath, ".bonsai-cache"), {
        recursive: true
      });

      if (clearCache) {
        this.logger.info(
          "[CACHE] Vidage explicite du cache de build (--clear-cache)"
        );
        this.cache.clear();
        await this.saveCache();
        this.initialized = true;
        return;
      }

      // Load the existing cache
      try {
        const cacheContent = await fs.readFile(this.cachePath, "utf-8");
        const cacheData = JSON.parse(cacheContent);

        // Convertir l'objet en Map
        this.cache = new Map(Object.entries(cacheData));
        this.logger.debug(
          `[CACHE] Cache chargé depuis le disque avec ${this.cache.size} entrées`
        );
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
          this.logger.warn(
            `[CACHE] Erreur lors du chargement du cache: ${error}`
          );
        }
        this.logger.info(
          "[CACHE] Aucun cache trouvé, création d'un cache vierge (premier build ou cache supprimé)"
        );
      }

      this.initialized = true;
    } catch (error) {
      this.logger.error(
        `[CACHE] Erreur lors de l'initialisation du cache: ${error}`
      );
      // On error, go on without a cache
      this.initialized = true;
    }
  }

  /**
   * Saves the cache on disk
   */
  private async saveCache(): Promise<void> {
    try {
      // The Map as an object, for JSON
      const cacheObject = Object.fromEntries(this.cache.entries());
      await fs.writeFile(
        this.cachePath,
        JSON.stringify(
          cacheObject,
          null,
          2
        )
      );
      this.logger.debug(`Cache sauvegardé avec ${this.cache.size} entrées`);
    } catch (error) {
      this.logger.error(`Erreur lors de la sauvegarde du cache: ${error}`);
    }
  }

  /**
   * Computes the hash of a file
   */
  private async calculateFileHash(filePath: string): Promise<string> {
    try {
      const content = await fs.readFile(filePath);
      return createHash("md5").update(content).digest("hex");
    } catch (error) {
      this.logger.error(
        `Erreur lors du calcul du hash pour ${filePath}: ${error}`
      );
      // On error, a unique hash, to force a rebuild
      return Date.now().toString();
    }
  }

  /**
   * Whether a file must be built again
   */
  public async shouldRebuild(
    filePath: string,
    outPath: string
  ): Promise<boolean> {
    if (!this.initialized) {
      await this.initialize();
    }

    // No output file: build it
    try {
      await fs.access(outPath);
    } catch {
      return true;
    }

    // The current hash of the file
    const currentHash = await this.calculateFileHash(filePath);

    // Is it in the cache?
    const cacheEntry = this.cache.get(filePath);

    if (!cacheEntry || cacheEntry.hash !== currentHash) {
      // Update the cache
      this.cache.set(filePath, {
        hash: currentHash,
        timestamp: Date.now()
      });

      // Save the cache (asynchronously)
      this.saveCache().catch(() => {});

      return true;
    }

    return false;
  }

  /**
   * Invalidates an entry of the cache
   */
  public async invalidateEntry(filePath: string): Promise<void> {
    if (!this.initialized) {
      await this.initialize();
    }

    this.cache.delete(filePath);
    this.saveCache().catch(() => {});
  }

  /**
   * Invalidates every entry of the cache under a folder
   */
  public async invalidateFolder(folderPath: string): Promise<void> {
    if (!this.initialized) {
      await this.initialize();
    }

    // Remove every entry whose path starts with folderPath
    for (const path of this.cache.keys()) {
      if (path.startsWith(folderPath)) {
        this.cache.delete(path);
      }
    }

    this.saveCache().catch(() => {});
  }
}

// Exporter l'instance
export const buildCache = BuildCache.me();
