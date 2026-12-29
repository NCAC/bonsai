/**
 * Vite compile les styles SCSS avec l'importeur de packages Node, pour les URL
 * `pkg:@rocss/sass/...` des combinators (Dart Sass ≥ 1.71).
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
