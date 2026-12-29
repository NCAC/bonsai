import { TFramework, TPackage } from "@build/build.types";

/**
 * Type representing the structure of the bonsai-components.yaml file
 */
export type TComponentsConfig = {
  libraries: string[];
  packages: string[];
};

/**
 * Type representing the organized components after analysis
 */
export type TOrganizedComponents = {
  framework: TFramework;
  libraries: TPackage[];
  packages: TPackage[];
  allPackages: Set<TPackage>;
};
