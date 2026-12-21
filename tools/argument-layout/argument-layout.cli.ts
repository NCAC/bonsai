/**
 * tsx tools/argument-layout/argument-layout.cli.ts [--check] [file.ts | dir]...
 *
 * Applies rule S9 (one parameter or argument per line beyond two) to the
 * TypeScript files dprint formats, or to the given files and directories.
 * Without `--check`, breaks the offending lists in place (run dprint
 * afterwards: `pnpm format` does both, the editor does both on save). With
 * `--check`, writes nothing and fails, listing every offending list
 * (`pnpm format:check`).
 */
import minimist from "minimist";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { relative, resolve } from "node:path";
import { findArgumentLayoutViolations, fixArgumentLayout } from "./argument-layout.rule";

const argv = minimist(process.argv.slice(2), { boolean: ["check"] });
/** Roots may be absolute (an editor passes the saved file): compare them relative to the repository. */
const roots: string[] = argv._.map((root) => relative(process.cwd(), resolve(String(root))));

/** The files dprint formats (dprint.json `includes` and `excludes`): both tools share one scope. */
const listed = execFileSync(
  "node_modules/.bin/dprint",
  ["output-file-paths"],
  { encoding: "utf-8" }
);
const files = listed
  .split("\n")
  .filter((file) => file !== "")
  .map((file) => relative(process.cwd(), file))
  .filter((file) =>
    roots.length === 0 || roots.some((root) => file === root || file.startsWith(`${root}/`))
  )
  .sort();

let offending = 0;
for (const file of files) {
  const text = readFileSync(file, "utf-8");
  if (argv.check) {
    for (const violation of findArgumentLayoutViolations(file, text)) {
      offending++;
      const message = violation.kind === "block"
        ? "multi-line block opened or closed inline"
        : `${violation.count} ${violation.kind} on one line`;
      console.error(`${file}:${violation.line}:${violation.column} ${message} (S9)`);
    }
  } else {
    const fixed = fixArgumentLayout(file, text);
    if (fixed !== text) {
      writeFileSync(file, fixed);
      offending++;
    }
  }
}

if (argv.check && offending > 0) {
  console.error(`✗ ${offending} list(s) break S9: run pnpm format`);
  process.exit(1);
}
console.log(argv.check ? `✓ ${files.length} file(s) follow S9` : `✓ ${offending} file(s) laid out`);
