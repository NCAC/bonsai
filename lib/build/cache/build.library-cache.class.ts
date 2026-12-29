// Cache management class for `library` components
import { ICacheStrategy } from "@build/cache/build.cache-strategy.types";
import { PathManager } from "@build/core/build.path-manager.class";
import { ComponentsRegistry } from "@build/initializing/build.components-registry.class";
import { execa } from "execa";
import fileSystem from "fs-extra";
import { load as loadYaml } from "js-yaml";
import { join } from "node:path";

export class LibraryCache implements ICacheStrategy<{ libraryName: string }> {
  private static instance: LibraryCache;
  private lockFilePath: string;
  private cacheStore: Map<string, string> = new Map(); // Map<libName, version>
  private pathManager = PathManager.me();
  private cacheFilePath: string;
  private componentsRegistry: ComponentsRegistry;
  private _loadPromise: Promise<void>;

  private constructor(
    lockFilePath: string,
    componentsRegistry: ComponentsRegistry
  ) {
    this.lockFilePath = lockFilePath;
    this.componentsRegistry = componentsRegistry;
    this.cacheFilePath = join(
      this.pathManager.rootPath,
      ".bonsai-cache",
      "library-cache.json"
    );
    // Force the asynchronous read at startup and make it awaitable
    this._loadPromise = this.loadCacheFromDisk();
  }

  static me(
    lockFilePath: string,
    componentsRegistry: ComponentsRegistry
  ): LibraryCache {
    if (!LibraryCache.instance) {
      LibraryCache.instance = new LibraryCache(
        lockFilePath,
        componentsRegistry
      );
    }
    return LibraryCache.instance;
  }

  private async loadCacheFromDisk() {
    try {
      await fileSystem.ensureDir(
        join(this.pathManager.rootPath, ".bonsai-cache")
      );
      if (await fileSystem.pathExists(this.cacheFilePath)) {
        const data = await fileSystem.readFile(this.cacheFilePath, "utf-8");
        this.cacheStore = new Map(Object.entries(JSON.parse(data)));
        // eslint-disable-next-line no-console
        console.info(
          `[CACHE][DEBUG] library-cache.json chargé (${this.cacheStore.size} entrées)`
        );
      } else {
        // eslint-disable-next-line no-console
        console.info(
          `[CACHE][DEBUG] library-cache.json absent, initialisation vide.`
        );
        this.cacheStore = new Map();
      }
    } catch (error) {
      // eslint-disable-next-line no-console
      console.warn(`[CACHE][DEBUG] Erreur lors du chargement du cache:`, error);
      this.cacheStore = new Map();
    }
  }

  private async saveCacheToDisk() {
    await fileSystem.ensureDir(
      join(this.pathManager.rootPath, ".bonsai-cache")
    );
    try {
      await fileSystem.writeFile(
        this.cacheFilePath,
        JSON.stringify(
          Object.fromEntries(this.cacheStore),
          null,
          2
        )
      );
      // eslint-disable-next-line no-console
      console.info(
        `[CACHE][DEBUG] library-cache.json écrit (${this.cacheStore.size} entrées)`
      );
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error(
        `[CACHE] Erreur lors de l'écriture du cache library-cache.json :`,
        error
      );
    }
  }

  /**
   * Reads a library's version (robust, `pnpm list --json` first)
   */
  public async getLibraryVersion(libraryName: string): Promise<string | null> {
    const organized = this.componentsRegistry.organizedComponents;
    if (!organized) {
      throw new Error("Le registry n'a pas encore collecté les composants");
    }
    const packageInformation = [...organized.libraries, ...organized.packages].find(
      (packageInformation) => packageInformation.name === libraryName
    );
    if (!packageInformation) {
      return null;
    }
    const dependencyName = packageInformation.upstreamDependency || libraryName;
    // 1. Main method: pnpm list --json
    try {
      const { stdout } = await execa("pnpm", ["list", dependencyName, "--json"]);
      const list = JSON.parse(stdout);
      if (Array.isArray(list) && list[0]?.version) {
        return list[0].version;
      }
    } catch (error) {
      // fallback minimal : node_modules
      try {
        const nodeModulesPath = join(
          this.pathManager.rootPath,
          "node_modules",
          dependencyName.replace(/^@/, "@")
        );
        const packageJsonPath = join(nodeModulesPath, "package.json");
        if (await fileSystem.pathExists(packageJsonPath)) {
          const packageJson = await fileSystem.readJSON(packageJsonPath);
          if (packageJson.version) {
            return packageJson.version;
          }
        }
      } catch {}
    }
    return null;
  }

  /**
   * Checks whether the library version changed since the last build
   */
  public async shouldRebuild(
    libraryName: string,
    lastVersion: string
  ): Promise<boolean> {
    const currentVersion = await this.getLibraryVersion(libraryName);
    if (!currentVersion) return true;
    return currentVersion !== lastVersion;
  }

  /**
   * Updates the library version in the cache
   */
  public updateCache(libraryName: string, version: string) {
    this.cacheStore.set(libraryName, version);
  }

  /**
   * Reads the version stored in the cache
   */
  public getCachedVersion(libraryName: string): string | undefined {
    return this.cacheStore.get(libraryName);
  }

  /**
   * Checks whether the cache is valid for the library (version unchanged)
   */
  public async isValid(target: { libraryName: string }): Promise<boolean> {
    const lastVersion = this.getCachedVersion(target.libraryName);
    if (!lastVersion) return false;
    const currentVersion = await this.getLibraryVersion(target.libraryName);
    return !!currentVersion && currentVersion === lastVersion;
  }

  /**
   * Restores the artifacts from the cache (nothing to do here: the cache only stores the version)
   */
  public async read(target: { libraryName: string }): Promise<boolean> {
    // For a library the cache only stores the version, there is no artifact to restore
    return this.isValid(target);
  }

  /**
   * Writes the current version to the cache and logs the content of the Map
   */
  public async write(target: { libraryName: string }): Promise<boolean> {
    const currentVersion = await this.getLibraryVersion(target.libraryName);
    if (!currentVersion) return false;
    this.updateCache(target.libraryName, currentVersion);
    try {
      await this.saveCacheToDisk();
    } catch (error) {
      console.error(
        `[CACHE] Erreur lors de l'écriture du cache library-cache.json :`,
        error
      );
      return false;
    }
    return true;
  }

  /**
   * Clears the cache for the given library
   */
  public async clear(target: { libraryName: string }): Promise<void> {
    this.cacheStore.delete(target.libraryName);
    await this.saveCacheToDisk();
  }

  /**
   * Lets callers explicitly wait until the cache is ready (read finished)
   */
  public async waitReady(): Promise<void> {
    // Wait for the loading promise to settle
    if (this._loadPromise) {
      await this._loadPromise;
    }
  }
}
