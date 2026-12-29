import { TFramework, TPackage } from "@build/build.types";
import { define } from "@build/plugins/build.rollup-plugin-define";
import commonjs from "@rollup/plugin-commonjs";
import nodeResolve from "@rollup/plugin-node-resolve";
import terser from "@rollup/plugin-terser";
import { join } from "node:path";
import { RollupOptions } from "rollup";
import typescript from "rollup-plugin-typescript2";

/**
 * Options of the JS pass for a library or a package.
 */
type TComponentJsOptions = {
  rootPath: string;
  /** Bundle written by the pass. */
  file: string;
  /** Forces helpers to be imported from tslib (libraries). */
  importHelpers: boolean;
};

/**
 * Options of the JS pass for one of the two framework bundles.
 */
type TFrameworkJsOptions = {
  rootPath: string;
  /** Bundle written by the pass. */
  file: string;
  /** Value of `__DEV__` in this bundle (ADR-06). */
  dev: boolean;
};

/**
 * Rollup options of the JS pass for a library or a package: one ES bundle,
 * its dependencies left external. The DTS pass is made once, for the
 * framework (ADR-29).
 */
export function createComponentJsRollupConfig(
  component: TPackage,
  { rootPath, file, importHelpers }: TComponentJsOptions
): RollupOptions {
  return {
    input: component.sourceFile,
    output: {
      file,
      format: "es",
      sourcemap: false,
      preserveModules: false,
      // Ajouter un banner pour documenter le bundle
      banner: `/**
 * ${component.name} - Version ${component.packageJson.version}
 * Bundled by Bonsai Build System
 * Date: ${new Date().toISOString()}
 */`
    },
    plugins: [
      // Résoudre les dépendances externes
      nodeResolve({
        extensions: [".ts", ".js", ".json"],
        preferBuiltins: true
      }),
      // Convertir CommonJS en ES modules
      commonjs(),
      typescript({
        tsconfig: join(rootPath, "tsconfig.json"),
        tsconfigOverride: {
          compilerOptions: {
            declaration: false,
            target: "es2020",
            module: "esnext",
            ...(importHelpers ? { importHelpers: true } : {})
          },
          include: [`${component.sourcePath}/**/*`],
          exclude: ["node_modules", "**/*.test.ts", "**/*.spec.ts"]
        },
        clean: true
      })
    ],
    external: component.dependencies
  };
}

/**
 * Rollup options of the JS pass for one framework bundle: everything inlined
 * (ADR-29), `__DEV__` replaced by a constant (ADR-06).
 */
export function createFrameworkJsRollupConfig(
  framework: TFramework,
  { rootPath, file, dev }: TFrameworkJsOptions
): RollupOptions {
  return {
    input: framework.sourceFile,
    output: {
      file,
      format: "es",
      sourcemap: false
    },
    plugins: [
      nodeResolve({
        extensions: [".ts", ".js", ".json"],
        preferBuiltins: false
      }),
      commonjs(),
      typescript({
        tsconfig: join(rootPath, "tsconfig.json"),
        tsconfigOverride: {
          compilerOptions: {
            declaration: false,
            target: "es2020",
            module: "esnext"
          },
          include: [`${framework.sourcePath}/**/*`],
          exclude: ["node_modules", "**/*.test.ts", "**/*.spec.ts"]
        },
        clean: true
      }),
      // ADR-06: `__DEV__` is a compile-time constant of each bundle.
      define({ __DEV__: dev }),
      // P-X3: the production bundle is minified. Class and function names are
      // kept, since messages and DevTools descriptions read `constructor.name`.
      ...(dev ? [] : [
        terser({
          module: true,
          keep_classnames: true,
          keep_fnames: true,
          format: { comments: false }
        })
      ])
    ],
    // ADR-29 : TOUT inliner — zéro dépendance transitive
    // valibot (Tier 1), immer (Tier 2), rxjs (Tier 3) + tous les @bonsai/*
    external: [],
    onwarn(warning, defaultHandler) {
      if (warning.code === "CIRCULAR_DEPENDENCY") return;
      defaultHandler(warning);
    }
  };
}
