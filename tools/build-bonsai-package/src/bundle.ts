import {
  rollup,
  InputOptions,
  OutputOptions,
  RollupBuild,
  Plugin
} from "rollup";
import fileSystem from "fs-extra";
import { BuildTool, BuildToolTest } from "./build-tool-class";

export async function bundle(
  buildTool: BuildTool | BuildToolTest,
  path: string,
  rollupOptions: BuildTool["rollupOptions"]
): Promise<void> {
  let bundle: RollupBuild;
  try {
    await fileSystem.ensureDir(path);
    bundle = await rollup(rollupOptions.input);
    await (bundle as RollupBuild).write(rollupOptions.output);
  } catch (error) {
    let errorMessage = "\n";
    Object.entries(error).forEach(([key, value]) => {
      if (typeof value !== "string") {
        value = JSON.stringify(value);
      }
      errorMessage += `
          * ${key}: ${value}
        `;
    });
    buildTool.logError(errorMessage);
  }
  if (bundle) {
    await (bundle as RollupBuild).close();
  }
}