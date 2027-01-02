/**
 * The development server: Vite serves the client and its modules; each HTML
 * page is rendered by the Application itself (src/shop.prerender.ts), with the
 * state of the Entities as `serverState`.
 *
 *   pnpm --filter @bonsai-examples/shop dev    →  http://localhost:5173
 */
import { readFileSync } from "node:fs";
import { createServer as createHttpServer } from "node:http";
import { join } from "node:path";
import { createServer as createViteServer } from "vite";
import type { TRendered } from "./src/shop.prerender";

// ─── 1. Configuration ──────────────────────────────────────────────────────

/** The folder of the example, root of Vite. */
const root = import.meta.dirname;
/** The port, 5173 unless `PORT` says otherwise (the tests use their own). */
const port = Number(process.env["PORT"] ?? 5173);

/** Vite as a middleware: it serves the modules, the server writes the HTML. */
const vite = await createViteServer({
  root,
  appType: "custom",
  // The HTML is rendered on each request: a reload is enough, with no hot replacement.
  server: { middlewareMode: true, hmr: false },
  logLevel: "warn"
});

// ─── 2. Escaping ───────────────────────────────────────────────────────────

/** JSON in a `<script>`: `<` escaped, so that no value closes the tag. */
const scriptJson = (value: unknown): string => JSON.stringify(value).replace(/</g, "\\u003c");

/** Text in the HTML: the three characters that could open or close a tag. */
const escapeText = (text: string): string =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// ─── 3. The server ─────────────────────────────────────────────────────────

/** Each GET that Vite does not serve is a page, rendered on the spot. */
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
        const { render } = (await vite.ssrLoadModule("/src/shop.prerender.ts")) as {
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
  console.log(`Bonsai shop: http://localhost:${port}`);
});
