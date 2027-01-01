// Types shared by the build system

import { IPackageJson } from "package-json-type";
import { InputOptions, OutputOptions, RollupOptions } from "rollup";

/**
 * A package, stored with its configuration
 */
export type TStoredPackage = {
  rootPath: string;
  packageName: string;
  distPath: string;
  sourcePath: string;
  outJsFile: string;
  outDtsFile: string;
  sourceFile: string;
  externalName?: string; // Propriété optionnelle pour les packages externes
  rollupOptions: {
    js: { input: RollupOptions; output: OutputOptions };
    dts: { input: RollupOptions; output: OutputOptions };
  };
};

/**
 * The framework bundle
 */
export type TFramework = {
  rootPath: string;
  distPath: string;
  sourcePath: string;
  outJsFile: string;
  outDtsFile: string;
  sourceFile: string;
  packages: string[];
  packageJson: IPackageJson;
};

/**
 * A package
 */
export type TPackage = {
  rootPath: string;
  name: string;
  distPath: string;
  sourcePath: string;
  outJsFile: string;
  outDtsFile: string;
  sourceFile: string;
  dependencies: string[];
  packageJson: IPackageJson;
  isLibrary?: boolean;
  namespace?: string | null;
  /**
   * Whether the package holds TypeScript types only (no JavaScript code)
   */
  isTypesOnly?: boolean;
  /**
   * Name of the upstream dependency whose version is tracked (for example 'rxjs' or 'valibot')
   */
  upstreamDependency?: string;
};

/**
 * All the packages, and the framework
 */
export type TPackagesAndFrameWork = {
  packages: TPackage[];
  framework: TFramework;
};
