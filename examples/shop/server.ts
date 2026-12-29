/**
 * Serveur de développement : Vite sert le client et ses modules ; chaque page
 * HTML est rendue par l'Application elle-même (src/server/prerender.ts), avec
 * l'état des Entities en `serverState`.
 *
 *   pnpm --filter @bonsai-examples/shop dev    →  http://localhost:5173
 */
import { readFileSync } from "node:fs";
import { createServer as createHttpServer } from "node:http";
import { join } from "node:path";
import { createServer as createViteServer } from "vite";
import type { TRendered } from "./src/server/prerender";

const root = import.meta.dirname;
const port = Number(process.env["PORT"] ?? 5173);

const vite = await createViteServer({
  root,
  appType: "custom",
  // Le HTML est rendu à chaque requête : un rechargement suffit, sans remplacement à chaud.
  server: { middlewareMode: true, hmr: false },
  logLevel: "warn"
});

/** Le JSON dans un `<script>` : `<` échappé, pour qu'aucune valeur ne ferme la balise. */
const scriptJson = (value: unknown): string => JSON.stringify(value).replace(/</g, "\\u003c");

const escapeText = (text: string): string =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const server = createHttpServer((request, response) => {
  vite.middlewares(
    request,
    response,
    async () => {
      const url = new URL(request.url ?? "/", `http://${request.headers.host ?? "localhost"}`);
      if (request.method !== "GET") {
        response.statusCode = 405;
        response.end();
        return;
      }
      try {
        const { render } = (await vite.ssrLoadModule("/src/server/prerender.ts")) as {
          render: (url: string) => TRendered;
        };
        const page = render(url.href);
        const shell = readFileSync(join(root, "index.html"), "utf8");
        const html = await vite.transformIndexHtml(
          url.pathname,
          shell
            .replace("<!--title-->", escapeText(page.title))
            .replace("<!--slots-->", page.slots)
            .replace("<!--state-->", scriptJson(page.state))
        );
        response.setHeader("Content-Type", "text/html; charset=utf-8");
        response.end(html);
      } catch (error) {
        vite.ssrFixStacktrace(error as Error);
        console.error(error);
        response.statusCode = 500;
        response.end(String(error));
      }
    }
  );
});

server.listen(port, () => {
  console.log(`Boutique Bonsai : http://localhost:${port}`);
});
