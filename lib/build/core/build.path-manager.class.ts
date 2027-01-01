import fileSystem from "fs-extra";
import { dirname, join } from "node:path";

/**
 * PathManager: the paths of the Bonsai repository.
 * The single place that gives the paths of the different
 * parts of the repository.
 *
 * It is a singleton, so that every part of the build
 * sees the same paths.
 */
export class PathManager {
  private static instance: PathManager;

  /**
   * Chemin racine de l'application Bonsai
   */
  private readonly _rootPath: string;

  /**
   * Path of the packages folder
   */
  private readonly _packagesPath: string;

  /**
   * Path of the tools folder
   */
  private readonly _toolsPath: string;

  /**
   * Path of the lib folder
   */
  private readonly _libPath: string;

  /**
   * Path of the Bonsai framework
   */
  private readonly _frameworkPath: string;

  /**
   * Private constructor: no direct instantiation
   */
  private constructor() {
    // Find the root path reliably
    this._rootPath = this.findRootPath();

    // The other paths
    this._packagesPath = join(this._rootPath, "packages");
    this._toolsPath = join(this._rootPath, "tools");
    this._libPath = join(this._rootPath, "lib");
    this._frameworkPath = join(this._rootPath, "core");

    console.log(
      `PathManager initialisé avec le chemin racine: ${this._rootPath}`
    );
  }

  /**
   * Returns the single instance of the PathManager
   */
  public static me(): PathManager {
    if (!PathManager.instance) {
      PathManager.instance = new PathManager();
    }
    return PathManager.instance;
  }

  /**
   * Finds the root path of the Bonsai repository,
   * by looking for the files and folders that mark it
   */
  private findRootPath(): string {
    // Start from the current working directory
    let currentDirectory = process.cwd();

    // Walk up the tree until the root folder is found
    while (currentDirectory !== "/") {
      // Is it the root of Bonsai? Look for the files and folders that mark it
      if (
        fileSystem.existsSync(join(currentDirectory, "bonsai-components.yaml")) &&
        fileSystem.existsSync(join(currentDirectory, "packages")) &&
        fileSystem.existsSync(join(currentDirectory, "lib"))
      ) {
        return currentDirectory;
      }

      // Remonter d'un niveau
      const parentDirectory = dirname(currentDirectory);

      // Cannot go further up: stop
      if (parentDirectory === currentDirectory) {
        break;
      }

      currentDirectory = parentDirectory;
    }

    // Not found: the current directory,
    // with a warning
    console.warn(
      `⚠️ Impossible de déterminer le chemin racine de Bonsai. Utilisation de ${process.cwd()} par défaut.`
    );
    return process.cwd();
  }

  /**
   * Chemin racine de l'application
   */
  get rootPath(): string {
    return this._rootPath;
  }

  /**
   * Path of the packages folder
   */
  get packagesPath(): string {
    return this._packagesPath;
  }

  /**
   * Path of the tools folder
   */
  get toolsPath(): string {
    return this._toolsPath;
  }

  /**
   * Path of the lib folder
   */
  get libraryPath(): string {
    return this._libPath;
  }

  /**
   * Path of the Bonsai framework
   */
  get frameworkPath(): string {
    return this._frameworkPath;
  }

  /**
   * Absolute path from a path relative to the root of the repository
   *
   * @param relativePath Path relative to the root of the repository
   * @returns Chemin absolu
   */
  public resolve(...relativePath: string[]): string {
    return join(this._rootPath, ...relativePath);
  }

  /**
   * Absolute path of a package, from its name
   *
   * @param packageName Name of the package (with or without @bonsai/)
   * @returns Absolute path of the package
   */
  public resolvePackage(packageName: string): string {
    // Remove the prefix @bonsai/, if any
    const normalizedName = packageName.replace(/^@bonsai\//, "");
    return join(this._packagesPath, normalizedName);
  }

  /**
   * Absolute path of a file inside a package
   *
   * @param packageName Name of the package (with or without @bonsai/)
   * @param relativePath Path relative to the package
   * @returns Absolute path of the file inside the package
   */
  public resolvePackageFile(
    packageName: string,
    ...relativePath: string[]
  ): string {
    return join(this.resolvePackage(packageName), ...relativePath);
  }

  /**
   * Whether a path exists
   *
   * @param filePath Path to check
   * @returns true if the path exists, false otherwise
   */
  public exists(filePath: string): boolean {
    return fileSystem.existsSync(filePath);
  }
}
