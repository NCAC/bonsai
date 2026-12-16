/**
 * Rule S9 of the code style guide: beyond two parameters or two arguments,
 * each one stands on its own line.
 *
 * Covers declarations (function, method, constructor, arrow function,
 * function expression, signatures and function types) and calls (`f(…)`,
 * `new C(…)`). The fix only breaks the list: it inserts a line break before
 * each element that shares a line with the opening parenthesis or with the
 * previous element; dprint then indents the result.
 */
import ts from "typescript";

/** Smallest list size the rule applies to. */
export const MINIMUM_ITEMS = 3;

export type TArgumentLayoutViolation = {
  /** 1-based line of the opening parenthesis. */
  readonly line: number;
  /** 1-based column of the opening parenthesis. */
  readonly column: number;
  readonly kind: "parameters" | "arguments";
  readonly count: number;
};

type TItemList = {
  readonly kind: TArgumentLayoutViolation["kind"];
  readonly openParenthesis: ts.Node;
  readonly items: readonly ts.Node[];
};

const itemList = (node: ts.Node): TItemList | undefined => {
  if (ts.isCallExpression(node) || ts.isNewExpression(node)) {
    const items = node.arguments ?? [];
    const openParenthesis = node
      .getChildren()
      .find((child) => child.kind === ts.SyntaxKind.OpenParenToken);
    return openParenthesis === undefined
      ? undefined
      : { kind: "arguments", openParenthesis, items };
  }
  if (ts.isFunctionLike(node)) {
    const openParenthesis = node
      .getChildren()
      .find((child) => child.kind === ts.SyntaxKind.OpenParenToken);
    return openParenthesis === undefined
      ? undefined
      : { kind: "parameters", openParenthesis, items: node.parameters };
  }
  return undefined;
};

/** Starts of the elements that share a line with what precedes them. */
const misplacedStarts = (list: TItemList, source: ts.SourceFile): number[] => {
  const lineOf = (position: number): number => source.getLineAndCharacterOfPosition(position).line;
  const starts: number[] = [];
  let previousEnd = list.openParenthesis.getEnd();
  for (const item of list.items) {
    const start = item.getStart(source);
    if (lineOf(start) === lineOf(previousEnd)) starts.push(start);
    previousEnd = item.getEnd();
  }
  return starts;
};

const visitLists = (source: ts.SourceFile, visit: (list: TItemList) => void): void => {
  const walk = (node: ts.Node): void => {
    const list = itemList(node);
    if (list !== undefined && list.items.length >= MINIMUM_ITEMS) visit(list);
    ts.forEachChild(node, walk);
  };
  walk(source);
};

const parse = (fileName: string, text: string): ts.SourceFile =>
  ts.createSourceFile(
    fileName,
    text,
    ts.ScriptTarget.Latest,
    true
  );

/** Lists of three or more elements that are not laid out one per line. */
export const findArgumentLayoutViolations = (
  fileName: string,
  text: string
): TArgumentLayoutViolation[] => {
  const source = parse(fileName, text);
  const violations: TArgumentLayoutViolation[] = [];
  visitLists(source, (list) => {
    if (misplacedStarts(list, source).length === 0) return;
    const position = source.getLineAndCharacterOfPosition(list.openParenthesis.getStart(source));
    violations.push({
      line: position.line + 1,
      column: position.character + 1,
      kind: list.kind,
      count: list.items.length
    });
  });
  return violations;
};

/** Inserts a line break before every misplaced element; indentation is left to dprint. */
export const fixArgumentLayout = (fileName: string, text: string): string => {
  const source = parse(fileName, text);
  const breaks = new Set<number>();
  visitLists(source, (list) => {
    for (const start of misplacedStarts(list, source)) breaks.add(start);
  });
  let fixed = text;
  for (const position of [...breaks].sort((left, right) => right - left)) {
    fixed = `${fixed.slice(0, position).trimEnd()}\n${fixed.slice(position)}`;
  }
  return fixed;
};
