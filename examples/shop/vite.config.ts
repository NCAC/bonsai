/**
 * Vite compiles the SCSS styles with the Node package importer, for the
 * `pkg:@rocss/sass/...` URLs of the combinators (Dart Sass ≥ 1.71).
 */
import { NodePackageImporter } from "sass";
import { defineConfig } from "vite";

export default defineConfig({
  css: {
    preprocessorOptions: {
      scss: { importers: [new NodePackageImporter()] }
    }
  }
});
