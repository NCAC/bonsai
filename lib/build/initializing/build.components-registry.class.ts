import { TFramework, TPackage } from "@build/build.types";
import { PathManager } from "@build/core/build.path-manager.class";
import { Logger } from "@build/monitoring/build.logger.class";
import fileSystem from "fs-extra";
import { load as yamlLoad } from "js-yaml";
import { join } from "node:path";
import { IPackageJson } from "package-json-type";
import { TComponentsConfig, TOrganizedComponents } from "./build.components-registry.types";
import { detectTypesOnlyPackage, detectUpstreamDependency } from "./build.package-detection";

/**
 * Class responsible for analyzing Bonsai components
 */
export class ComponentsRegistry {
  private static instance: ComponentsRegistry;
  private logger: Logger;
  private pathManager: PathManager;
  private _organizedComponents: TOrganizedComponents | null = null;

  /**
   * Private constructor for singleton
   */
  private constructor() {
    this.logger = Logger.me();
    this.pathManager = PathManager.me();
  }

  /**
   * Get the analyzer instance
   */
  public static me(): ComponentsRegistry {
    if (!ComponentsRegistry.instance) {
      ComponentsRegistry.instance = new ComponentsRegistry();
    }
    return ComponentsRegistry.instance;
  }

  /**
   * Collect all Bonsai components
   */
  public async collect(): Promise<TOrganizedComponents> {
    this.logger.info("Collecting Bonsai components...");

    // Load component configuration file
    const componentsConfig = await this.loadComponentsConfig();

    // Retrieve the framework
    const framework = await this.collectFramework();

    // Retrieve libraries
    const libraries = await this.collectComponents(
      componentsConfig.libraries,
      true
    );

    // Retrieve internal packages
    const packages = await this.collectComponents(
      componentsConfig.packages,
      false
    );

    // Create a Set with all packages
    const allPackages = new Set<TPackage>([...libraries, ...packages]);

    this.logger.info(
      `Collection completed: 1 framework, ${libraries.length} libraries, ${packages.length} packages`
    );

    // Store the organized result
    this._organizedComponents = {
      framework,
      libraries,
      packages,
      allPackages
    };

    return this._organizedComponents;
  }

  /**
   * Access the last organized collection result (null if not collected)
   */
  public get organizedComponents(): TOrganizedComponents | null {
    return this._organizedComponents;
  }

  /**
   * Load component configuration from YAML file
   */
  private async loadComponentsConfig(): Promise<TComponentsConfig> {
    const configPath = join(
      this.pathManager.rootPath,
      "bonsai-components.yaml"
    );

    try {
      // Check that the file exists
      await fileSystem.access(configPath);
      this.logger.info(`Component configuration file found: ${configPath}`);

      // Read and parse the YAML file
      const configContent = await fileSystem.readFile(configPath, "utf-8");
      const config = yamlLoad(configContent) as Partial<TComponentsConfig>;

      // Ensure that the libraries and packages sections exist, even if they are empty
      const librariesList = Array.isArray(config.libraries)
        ? config.libraries
        : [];
      const packagesList = Array.isArray(config.packages)
        ? config.packages
        : [];

      // Return the normalized configuration
      const result: TComponentsConfig = {
        libraries: librariesList,
        packages: packagesList
      };

      this.logger.debug(
        `Configuration loaded: ${librariesList.length} libraries, ${packagesList.length} packages`
      );
      return result;
    } catch (error) {
      this.logger.error(`Error loading configuration: ${error}`);
      throw new Error(`Unable to load component configuration: ${error}`);
    }
  }

  /**
   * Retrieve the framework
   */
  private async collectFramework(): Promise<TFramework> {
    const frameworkPath = this.pathManager.frameworkPath;

    try {
      // Check that the folder exists
      await fileSystem.access(frameworkPath);

      // Read the package.json
      const packageJsonPath = join(frameworkPath, "package.json");
      const packageJsonContent = await fileSystem.readFile(
        packageJsonPath,
        "utf-8"
      );
      const packageJson: IPackageJson = JSON.parse(packageJsonContent);

      // Validate the name
      if (!packageJson.name) {
        throw new Error("The framework has no name in its package.json");
      }

      // Extract dependencies
      const packages: string[] = [];
      if (packageJson.dependencies) {
        Object.keys(packageJson.dependencies).forEach((dependency) => {
          packages.push(dependency);
        });
      }

      // Determine paths
      const sourcePath = join(frameworkPath, "src");
      const distPath = join(frameworkPath, "dist");
      const sourceFile = join(sourcePath, "bonsai.ts");
      const outJsFile = join(distPath, "bonsai.js");
      const outDtsFile = join(distPath, "bonsai.d.ts");

      this.logger.info(`Framework analyzed: ${packageJson.name}`);

      return {
        rootPath: frameworkPath,
        distPath,
        sourcePath: sourcePath,
        outJsFile,
        outDtsFile,
        sourceFile: sourceFile,
        packages,
        packageJson
      };
    } catch (error) {
      this.logger.error(`Error analyzing framework: ${error}`);
      throw new Error(`Unable to analyze framework: ${error}`);
    }
  }

  /**
   * Retrieve a list of components
   */
  private async collectComponents(
    componentNames: string[],
    isLibrary: boolean
  ): Promise<TPackage[]> {
    const components: TPackage[] = [];
    const componentType = isLibrary ? "library" : "package";

    for (const name of componentNames) {
      try {
        // Extract the package name without the @bonsai/ prefix
        const packageName = name.replace(/^@bonsai\//, "");
        const component = await this.collectComponent(packageName, isLibrary);
        components.push(component);
        this.logger.debug(`${componentType} analyzed: ${name}`);
      } catch (error) {
        this.logger.warn(`Error analyzing ${componentType} ${name}: ${error}`);
      }
    }

    this.logger.info(`${components.length} ${componentType}s analyzed`);
    return components;
  }

  /**
   * Retrieve a specific component
   */
  private async collectComponent(
    packageName: string,
    isLibrary: boolean
  ): Promise<TPackage> {
    const packagePath = join(this.pathManager.packagesPath, packageName);

    try {
      // Check that the folder exists
      await fileSystem.access(packagePath);

      // Read the package.json
      const packageJsonPath = join(packagePath, "package.json");
      const packageJsonContent = await fileSystem.readFile(
        packageJsonPath,
        "utf-8"
      );
      const packageJson: IPackageJson = JSON.parse(packageJsonContent);

      // Validate the name
      if (!packageJson.name) {
        throw new Error(
          `The component ${packageName} has no name in its package.json`
        );
      }

      // Extract dependencies
      const dependencies: string[] = [];
      if (packageJson.dependencies) {
        Object.keys(packageJson.dependencies).forEach((dependency) => {
          dependencies.push(dependency);
        });
      }

      // Determine paths
      const sourcePath = join(packagePath, "src");
      const distPath = join(packagePath, "dist");

      // Determine file names based on package.json if possible
      // Remove prefixes like ./dist/, ./, ./src/, src/ and change .ts to .js for main
      const mainFile = packageJson.main
        ? packageJson.main
          .replace(/^\.\/dist\//, "")
          .replace(/^\.\/src\//, "")
          .replace(/^src\//, "")
          .replace(/^\.\//, "")
          .replace(/\.ts$/, ".js")
        : `${packageName}.js`;
      const typesFile = packageJson.types
        ? packageJson.types
          .replace(/^\.\/dist\//, "")
          .replace(/^\.\/src\//, "")
          .replace(/^src\//, "")
          .replace(/^\.\//, "")
          // `.ts` → `.d.ts`, mais ne pas redoubler un `.d.ts` déjà présent
          // (sinon `index.d.ts` deviendrait `index.d.d.ts`).
          .replace(/(?<!\.d)\.ts$/, ".d.ts")
        : `${packageName}.d.ts`;

      // Determine the source file
      let sourceFileName = `${packageName}.ts`;
      // If src is specified in package.json, use it
      if (packageJson.src) {
        sourceFileName = packageJson.src.replace(/^\.\/src\//, "");
      }

      const sourceFile = join(sourcePath, sourceFileName);
      const outJsFile = join(distPath, mainFile);
      const outDtsFile = join(distPath, typesFile);

      // Extract the namespace
      const namespace = packageJson.namespace || null;

      // Detect upstream dependency
      const upstreamDependency = detectUpstreamDependency(packageJson);

      // Detect if this is a types-only package
      const isTypesOnly = await detectTypesOnlyPackage(
        packagePath,
        packageJson
      );

      if (isTypesOnly) {
        this.logger.info(
          `📝 Package ${packageJson.name} detected as types-only`
        );
      }

      return {
        rootPath: packagePath,
        name: packageJson.name,
        distPath,
        sourcePath: sourcePath,
        outJsFile,
        outDtsFile,
        sourceFile: sourceFile,
        dependencies,
        packageJson,
        isLibrary,
        namespace,
        upstreamDependency,
        isTypesOnly
      };
    } catch (error) {
      this.logger.error(`Error analyzing component ${packageName}: ${error}`);
      throw new Error(`Unable to analyze component ${packageName}: ${error}`);
    }
  }
}

// Export the instance
export const componentsRegistry = ComponentsRegistry.me();

/**
 * Utility function to collect Bonsai components
 */
export async function collectComponents(): Promise<TOrganizedComponents> {
  return componentsRegistry.collect();
}
