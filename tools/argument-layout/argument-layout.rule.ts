/**
 * Rule S9 of the code style guide: beyond two parameters or two arguments,
 * each one stands on its own line.
 *
 * Covers declarations (function, method, constructor, arrow function,
 * function expression, signatures and function types) and calls (`f(…)`,
 * `new C(…)`). The fix only breaks the list: it inserts a line break before
 * each element that shares a line with the opening parenthesis or with the
 * previous element; dprint then indents the result.
 *
 * Breaking a list can turn a one-line statement into a multi-line one. dprint
 * then braces a bare `if`/`else`/loop body without breaking the line after `{`
 * (`} else {call(` … `);}`), and keeps that layout as stable. So the fix braces
 * such a body itself, and the rule also reports (and the fix repairs) a
 * multi-line block whose first statement starts on the line of `{` or whose
 * last statement ends on the line of `}`.
 */
import typescript from "typescript";

/** Smallest list size the rule applies to. */
const MINIMUM_ITEMS = 3;

export type TArgumentLayoutViolation = {
  /** 1-based line of the opening parenthesis, or of the opening brace for a block. */
  readonly line: number;
  /** 1-based column of the opening parenthesis, or of the opening brace for a block. */
  readonly column: number;
  readonly kind: "parameters" | "arguments" | "block";
  /** Elements of the list, or statements of the block. */
  readonly count: number;
};

type TItemList = {
  readonly kind: "parameters" | "arguments";
  readonly openParenthesis: typescript.Node;
  readonly items: readonly typescript.Node[];
};

/** A text insertion; a line break also drops the blanks that precede it. */
type TInsertion = {
  readonly position: number;
  readonly text: string;
};

const openParenthesisOf = (node: typescript.Node): typescript.Node | undefined =>
  node.getChildren().find((child) => child.kind === typescript.SyntaxKind.OpenParenToken);

const itemList = (node: typescript.Node): TItemList | undefined => {
  const isCall = typescript.isCallExpression(node) || typescript.isNewExpression(node);
  if (!isCall && !typescript.isFunctionLike(node)) {
    return undefined;
  }
  const openParenthesis = openParenthesisOf(node);
  if (openParenthesis === undefined) {
    return undefined;
  }
  return isCall
    ? { kind: "arguments", openParenthesis, items: node.arguments ?? [] }
    : {
      kind: "parameters",
      openParenthesis,
      items: (node as typescript.SignatureDeclaration).parameters
    };
};

const lineOf = (source: typescript.SourceFile, position: number): number =>
  source.getLineAndCharacterOfPosition(position).line;

/** Starts of the elements that share a line with what precedes them. */
const misplacedStarts = (list: TItemList, source: typescript.SourceFile): number[] => {
  const starts: number[] = [];
  let previousEnd = list.openParenthesis.getEnd();
  for (const item of list.items) {
    const start = item.getStart(source);
    if (lineOf(source, start) === lineOf(source, previousEnd)) {
      starts.push(start);
    }
    previousEnd = item.getEnd();
  }
  return starts;
};

/** Line breaks a multi-line block lacks after `{` and before `}`. */
const blockBreaks = (block: typescript.Block, source: typescript.SourceFile): number[] => {
  const statements = block.statements;
  const open = block.getStart(source);
  const close = block.getEnd() - 1;
  if (statements.length === 0 || lineOf(source, open) === lineOf(source, close)) {
    return [];
  }
  const breaks: number[] = [];
  const first = statements[0]!.getStart(source);
  if (lineOf(source, first) === lineOf(source, open)) {
    breaks.push(first);
  }
  if (lineOf(source, statements[statements.length - 1]!.getEnd()) === lineOf(source, close)) {
    breaks.push(close);
  }
  return breaks;
};

/** The bare (unbraced) bodies of `if`, `else` and loops; an `else if` is not a body to brace. */
const bareBodies = (node: typescript.Node): typescript.Statement[] => {
  const bodies: typescript.Statement[] = [];
  if (typescript.isIfStatement(node)) {
    bodies.push(node.thenStatement);
    if (node.elseStatement !== undefined && !typescript.isIfStatement(node.elseStatement)) {
      bodies.push(node.elseStatement);
    }
  } else if (typescript.isIterationStatement(node, false)) {
    bodies.push(node.statement);
  }
  return bodies.filter((body) => !typescript.isBlock(body));
};

const walk = (source: typescript.SourceFile, visit: (node: typescript.Node) => void): void => {
  const visitNode = (node: typescript.Node): void => {
    visit(node);
    typescript.forEachChild(node, visitNode);
  };
  visitNode(source);
};

const listOf = (node: typescript.Node): TItemList | undefined => {
  const list = itemList(node);
  return list !== undefined && list.items.length >= MINIMUM_ITEMS ? list : undefined;
};

const parse = (fileName: string, text: string): typescript.SourceFile =>
  typescript.createSourceFile(
    fileName,
    text,
    typescript.ScriptTarget.Latest,
    true
  );

/** Lists of three or more elements not laid out one per line, and multi-line blocks opened or closed inline. */
export const findArgumentLayoutViolations = (
  fileName: string,
  text: string
): TArgumentLayoutViolation[] => {
  const source = parse(fileName, text);
  const violations: TArgumentLayoutViolation[] = [];
  const report = (
    node: typescript.Node,
    kind: TArgumentLayoutViolation["kind"],
    count: number
  ): void => {
    const position = source.getLineAndCharacterOfPosition(node.getStart(source));
    violations.push({ line: position.line + 1, column: position.character + 1, kind, count });
  };
  walk(source, (node) => {
    const list = listOf(node);
    if (list !== undefined && misplacedStarts(list, source).length > 0) {
      report(
        list.openParenthesis,
        list.kind,
        list.items.length
      );
    }
    if (typescript.isBlock(node) && blockBreaks(node, source).length > 0) {
      report(
        node,
        "block",
        node.statements.length
      );
    }
  });
  return violations;
};

/**
 * Breaks every misplaced element and inline block edge, and braces a bare body
 * whose lists it breaks; indentation is left to dprint.
 */
export const fixArgumentLayout = (fileName: string, text: string): string => {
  const source = parse(fileName, text);
  const breaks = new Set<number>();
  const bodies: typescript.Statement[] = [];
  walk(source, (node) => {
    const list = listOf(node);
    if (list !== undefined) {
      for (const start of misplacedStarts(list, source)) {
        breaks.add(start);
      }
    }
    if (typescript.isBlock(node)) {
      for (const position of blockBreaks(node, source)) {
        breaks.add(position);
      }
    }
    bodies.push(...bareBodies(node));
  });
  const insertions: TInsertion[] = [...breaks].map((position) => ({ position, text: "\n" }));
  for (const body of bodies) {
    const start = body.getStart(source);
    const end = body.getEnd();
    if ([...breaks].some((position) => position > start && position < end)) {
      insertions.push({ position: start, text: "{\n" }, { position: end, text: "\n}" });
    }
  }
  let fixed = text;
  for (const insertion of insertions.sort((left, right) => right.position - left.position)) {
    const before = fixed.slice(0, insertion.position);
    const kept = insertion.text.startsWith("\n") ? before.trimEnd() : before;
    fixed = `${kept}${insertion.text}${fixed.slice(insertion.position)}`;
  }
  return fixed;
};
