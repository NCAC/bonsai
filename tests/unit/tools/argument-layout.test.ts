/**
 * Test — rule S9 of the code style guide: beyond two parameters or two
 * arguments, each one stands on its own line (tools/argument-layout).
 */

import { describe, expect, it } from "@jest/globals";
import {
  findArgumentLayoutViolations,
  fixArgumentLayout
} from "@tools/argument-layout/argument-layout.rule";

const violations = (text: string) => findArgumentLayoutViolations("sample.ts", text);

describe("findArgumentLayoutViolations", () => {
  it("accepts lists of one or two elements on one line", () => {
    expect(violations("function pair(left: number, right: number) {}\npair(1, 2);\n")).toEqual([]);
  });

  it("accepts three elements or more laid out one per line", () => {
    const text = "function three(\n  first: number,\n  second: number,\n  third: number\n) {}\n" +
      "three(\n  1,\n  2,\n  3\n);\n";
    expect(violations(text)).toEqual([]);
  });

  it("reports the parameters of every kind of declaration", () => {
    const text = [
      "function declared(a: 1, b: 2, c: 3) {}",
      "const arrow = (a: 1, b: 2, c: 3) => a;",
      "const expression = function (a: 1, b: 2, c: 3) {};",
      "class Sample { constructor(a: 1, b: 2, c: 3) {} method(a: 1, b: 2, c: 3) {} }",
      "type TFunction = (a: 1, b: 2, c: 3) => void;",
      "interface ISample { signature(a: 1, b: 2, c: 3): void }"
    ].join("\n");
    const found = violations(text);
    expect(found).toHaveLength(7);
    expect(found.every((violation) => violation.kind === "parameters")).toBe(true);
  });

  it("reports the arguments of calls and of new", () => {
    const found = violations("call(1, 2, 3);\nnew Sample(1, 2, 3);\n");
    expect(found).toEqual([
      { line: 1, column: 5, kind: "arguments", count: 3 },
      { line: 2, column: 11, kind: "arguments", count: 3 }
    ]);
  });

  it("reports a list broken after the parenthesis but with two elements sharing a line", () => {
    expect(violations("call(\n  1, 2,\n  3\n);\n")).toHaveLength(1);
  });

  it("reports an element that follows a multi-line element on its last line", () => {
    expect(violations("call(\n  1,\n  () => {\n  }, 3\n);\n")).toHaveLength(1);
  });

  it("reports a multi-line block opened or closed on the line of its statements", () => {
    expect(violations("if (ready) {\n  go();\n} else {call(\n  1,\n  2,\n  3\n);}\n")).toEqual([
      { line: 3, column: 8, kind: "block", count: 1 }
    ]);
  });

  it("accepts a block on a single line", () => {
    expect(violations("if (ready) { go(); }\n")).toEqual([]);
  });
});

describe("fixArgumentLayout", () => {
  it("breaks the line before each misplaced element, and only there", () => {
    expect(fixArgumentLayout("sample.ts", "call(1, 2, 3);\npair(1, 2);\n"))
      .toBe("call(\n1,\n2,\n3);\npair(1, 2);\n");
  });

  it("fixes nested lists in one pass", () => {
    const fixed = fixArgumentLayout("sample.ts", "outer(1, inner(2, 3, 4), 5);\n");
    expect(findArgumentLayoutViolations("sample.ts", fixed)).toEqual([]);
  });

  it("braces a bare else body whose call it breaks, each brace on its own line", () => {
    expect(fixArgumentLayout("sample.ts", "if (ready) {\n  go();\n} else call(1, 2, 3);\n"))
      .toBe("if (ready) {\n  go();\n} else {\ncall(\n1,\n2,\n3);\n}\n");
  });

  it("leaves a bare body alone when its call does not need breaking", () => {
    const text = "if (ready) call(1, 2);\n";
    expect(fixArgumentLayout("sample.ts", text)).toBe(text);
  });

  it("repairs a multi-line block opened and closed inline", () => {
    const fixed = fixArgumentLayout("sample.ts", "if (ready) {call(\n  1,\n  2,\n  3\n);}\n");
    expect(fixed).toBe("if (ready) {\ncall(\n  1,\n  2,\n  3\n);\n}\n");
    expect(findArgumentLayoutViolations("sample.ts", fixed)).toEqual([]);
  });

  it("leaves a conforming file untouched", () => {
    const text = "call(\n  1,\n  2,\n  3\n);\n";
    expect(fixArgumentLayout("sample.ts", text)).toBe(text);
  });
});
