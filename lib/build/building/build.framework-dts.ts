import { TFramework } from "@build/build.types";
import { PathManager } from "@build/core/build.path-manager.class";
import { ComponentsRegistry } from "@build/initializing/build.components-registry.class";
import { Logger } from "@build/monitoring/build.logger.class";
import fs from "fs-extra";
import { execSync } from "node:child_process";
import { join, relative } from "node:path";
import { rollup } from "rollup";
import { createDtsRollupConfig, postProcessDts } from "./build.dts-config";

/**
 * DTS pass of the framework — generates a flat bonsai.d.ts with rollup-plugin-dts
 *
 * Flow (reproduces the proof of concept of ADR-29):
 *   1. tsc --emitDeclarationOnly → one .d.ts per file in .dts-temp/
 *   2. rollup + rollup-plugin-dts → bonsai.d.ts (a single bundle, everything inlined)
 *   3. Post-processing: removal of the stray /// <reference path>
 *   4. Removal of the temporary folder
 */
export async function buildFrameworkDts(framework: TFramework): Promise<void> {
  const logger = Logger.me();
  const rootPath = PathManager.me().rootPath;
  const temporaryDirectory = join(rootPath, ".dts-temp");
  const temporaryTsconfig = join(rootPath, ".dts-tsconfig.json");

  try {
    // Every component, from the registry
    const components = ComponentsRegistry.me().organizedComponents;
    if (!components) {
      throw new Error(
        "ComponentsRegistry non initialisé — appeler collect() d'abord"
      );
    }

    const allPackages = [...components.libraries, ...components.packages];

    // ── 1. The tsc paths and includes ─────────────────────
    const tscPaths: Record<string, string[]> = {};
    const includes: string[] = [
      relative(rootPath, framework.sourcePath) + "/**/*.ts"
    ];

    for (const packageInformation of allPackages) {
      if (packageInformation.isTypesOnly) {
        // Types only: resolved to the original index.d.ts (convention)
        const indexRel = relative(rootPath, join(packageInformation.rootPath, "index"));
        tscPaths[packageInformation.name] = [`./${indexRel}`];
      } else {
        const sourceRelative = relative(rootPath, packageInformation.sourceFile).replace(
          /\.ts$/,
          ""
        );
        tscPaths[packageInformation.name] = [`./${sourceRelative}`];
        includes.push(relative(rootPath, packageInformation.sourcePath) + "/**/*.ts");
      }
    }

    // ── 2. Write the temporary tsconfig ───────────────────
    const tsconfigContent = {
      compilerOptions: {
        declaration: true,
        emitDeclarationOnly: true,
        outDir: "./.dts-temp",
        rootDir: ".",
        module: "ESNext",
        moduleResolution: "node",
        target: "ES2020",
        esModuleInterop: true,
        allowSyntheticDefaultImports: true,
        skipLibCheck: true,
        baseUrl: ".",
        paths: tscPaths
      },
      include: includes
    };

    await fs.writeJson(
      temporaryTsconfig,
      tsconfigContent,
      { spaces: 2 }
    );

    // ── 3. tsc --emitDeclarationOnly ──────────────────────
    logger.debug("Génération des .d.ts individuels (tsc)...");
    try {
      execSync(`npx tsc -p "${temporaryTsconfig}"`, {
        cwd: rootPath,
        stdio: "pipe",
        encoding: "utf-8"
      });
    } catch (tscError: any) {
      // tsc can emit .d.ts files even with non-blocking errors
      const barrelDts = join(
        temporaryDirectory,
        relative(rootPath, framework.sourceFile).replace(/\.ts$/, ".d.ts")
      );
      if (fs.existsSync(barrelDts)) {
        logger.warn(
          "tsc a émis des erreurs mais les .d.ts ont été générés — on continue"
        );
      } else {
        throw new Error(
          `tsc --emitDeclarationOnly a échoué sans produire de .d.ts : ${
            tscError.stderr?.toString().slice(0, 500) || tscError.message
          }`
        );
      }
    }

    // ── 4. The rollup-plugin-dts paths ────────────────────
    // Types only: the original resolution (already .d.ts)
    // Regular packages: the .d.ts files generated in .dts-temp/
    const dtsPaths: Record<string, string[]> = {};
    for (const packageInformation of allPackages) {
      if (packageInformation.isTypesOnly) {
        const indexRel = relative(rootPath, join(packageInformation.rootPath, "index"));
        dtsPaths[packageInformation.name] = [`./${indexRel}`];
      } else {
        const sourceRelative = relative(rootPath, packageInformation.sourceFile).replace(
          /\.ts$/,
          ""
        );
        dtsPaths[packageInformation.name] = [`./.dts-temp/${sourceRelative}`];
      }
    }

    // ── 5. rollup + rollup-plugin-dts ─────────────────────
    const barrelDts = join(
      temporaryDirectory,
      relative(rootPath, framework.sourceFile).replace(/\.ts$/, ".d.ts")
    );

    const { input, output } = createDtsRollupConfig({
      inputDts: barrelDts,
      outputDts: framework.outDtsFile,
      tsconfig: temporaryTsconfig,
      compilerOptions: {
        baseUrl: rootPath,
        paths: dtsPaths
      },
      external: [] // ADR-29 : tout inliner
    });

    const dtsBundle = await rollup(input);
    await dtsBundle.write(output);
    await dtsBundle.close();

    // ── 6. Post-processing ────────────────────────────────
    // The public namespaces of the wrappers (field `namespace` of the package.json)
    // For example ["RXJS", "Valibot"] — used to rename the internal rollup aliases
    const knownNamespaces = allPackages
      .map((packageInformation) => packageInformation.namespace)
      .filter((namespace): namespace is string =>
        typeof namespace === "string" && namespace.length > 0
      );

    const { removedReferences: removedReferences, renamedNamespaces } = postProcessDts(
      framework.outDtsFile,
      knownNamespaces
    );
    if (removedReferences > 0) {
      logger.debug(
        `Post-processing : ${removedReferences} triple-slash reference(s) supprimée(s)`
      );
    }
    if (Object.keys(renamedNamespaces).length > 0) {
      logger.info(
        `Post-processing : namespaces renommés — ${
          Object.entries(
            renamedNamespaces
          )
            .map(([key, value]) => `${key} → ${value}`)
            .join(", ")
        }`
      );
    }

    // ── 7. Statistiques ───────────────────────────────────
    const stat = await fs.stat(framework.outDtsFile);
    logger.info(`bonsai.d.ts — ${Math.round(stat.size / 1024)} KB`);
  } finally {
    // ── 8. Nettoyage ──────────────────────────────────────
    await fs.remove(temporaryDirectory).catch(() => {});
    await fs.remove(temporaryTsconfig).catch(() => {});
  }
}
