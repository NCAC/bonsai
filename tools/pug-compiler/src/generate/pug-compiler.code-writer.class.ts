/**
 * Writes the lines of a generated module, indented by block, and gives the
 * fresh names of its local variables.
 */
export class CodeWriter {
  readonly #lines: string[] = [];
  #depth = 0;
  #counter = 0;

  line(text = ""): this {
    this.#lines.push(text === "" ? "" : "  ".repeat(this.#depth) + text);
    return this;
  }

  open(text: string): this {
    this.line(text);
    this.#depth++;
    return this;
  }

  close(text = "}"): this {
    this.#depth--;
    return this.line(text);
  }

  /** A local name not yet used in the current function: `$n0`, `$n1`… */
  fresh(prefix: string): string {
    return `${prefix}${this.#counter++}`;
  }

  /** Starts the numbering of fresh names again, at the start of a function. */
  resetNames(): void {
    this.#counter = 0;
  }

  toString(): string {
    return this.#lines.join("\n") + "\n";
  }
}
