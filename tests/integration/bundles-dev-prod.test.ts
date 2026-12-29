/**
 * Test — `__DEV__` is a compile-time constant of each framework bundle (ADR-06)
 *
 * Reads the versioned artefacts (ADR-30): `core/dist/bonsai.js` is the
 * development bundle, `core/dist/bonsai.prod.js` the production bundle, chosen
 * by the `production` condition of `exports` in `core/package.json`.
 * Both are self-contained (ADR-29); the production bundle is minified (P-X3).
 */

import { describe, expect, it } from "@jest/globals";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

const root = join(
  __dirname,
  "..",
  ".."
);
const read = (file: string): string =>
  readFileSync(
    join(
      root,
      "core",
      "dist",
      file
    ),
    "utf8"
  );
/** Code without its comments, which may still name `__DEV__`. */
const code = (source: string): string =>
  source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

describe("ADR-06 — development and production bundles", () => {
  it("leaves no free `__DEV__` in either bundle", () => {
    for (const file of ["bonsai.js", "bonsai.prod.js"]) {
      expect(code(read(file))).not.toMatch(/\b__DEV__\b/);
    }
  });

  it("keeps the console sink of the trace in development only (O2)", () => {
    expect(code(read("bonsai.js"))).toMatch(/reportToConsole\(entry\)/);
    expect(code(read("bonsai.prod.js"))).not.toMatch(/reportToConsole/);
  });

  it("selects the production bundle by the `production` condition of `exports`", () => {
    const packageJson = JSON.parse(readFileSync(
      join(
        root,
        "core",
        "package.json"
      ),
      "utf8"
    )) as {
      exports: { ".": Record<string, string> };
    };
    expect(packageJson.exports["."]).toEqual({
      types: "./dist/bonsai.d.ts",
      production: "./dist/bonsai.prod.js",
      default: "./dist/bonsai.js"
    });
  });
});

/** A static or dynamic import, or a re-export from another module. */
const MODULE_IMPORT =
  /\bimport\s*(?:[{*("'])|\bimport\s+[\w$]+\s*(?:,|from\b)|\bexport\s*(?:\*|\{[^}]*\})\s*from\s*["']/;

/** Upper bound of the gzipped production bundle: raise it deliberately. */
const PROD_GZIP_BUDGET = 90_000;

/** Names a bundle exports once loaded by Node, without bundler or test runner. */
const loadedExports = (file: string): string[] =>
  JSON.parse(execFileSync(
    process.execPath,
    [
      "--input-type=module",
      "-e",
      `const m = await import(${
        JSON.stringify(join(
          root,
          "core",
          "dist",
          file
        ))
      });
       console.log(JSON.stringify(Object.keys(m).sort()));`
    ],
    { encoding: "utf8" }
  )) as string[];

describe("ADR-29, P-X3 — self-contained bundles, minified production", () => {
  it("imports nothing at run time, not even a types-only package", () => {
    for (const file of ["bonsai.js", "bonsai.prod.js"]) {
      expect(code(read(file))).not.toMatch(MODULE_IMPORT);
    }
  });

  it("loads in Node and exposes the same names in both bundles", () => {
    const development = loadedExports("bonsai.js");
    expect(development).toContain("Application");
    expect(loadedExports("bonsai.prod.js")).toEqual(development);
  });

  it("minifies the production bundle and keeps it within its budget", () => {
    const production = read("bonsai.prod.js");
    expect(production.length).toBeLessThan(read("bonsai.js").length / 2);
    expect(gzipSync(production).length).toBeLessThanOrEqual(PROD_GZIP_BUDGET);
  });

  it("keeps class names, read by messages and descriptions", () => {
    expect(read("bonsai.prod.js")).toMatch(/class Application\b/);
  });
});
