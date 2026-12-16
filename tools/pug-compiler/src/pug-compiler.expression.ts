/**
 * JavaScript expressions of a template: free identifiers and renaming.
 *
 * An identifier of an expression is either a variable of the template scope
 * (loop item, index, mixin parameter: renamed to a unique name), an
 * ECMAScript global, or a field of the template data (`TData`).
 */
import typescript from "typescript";

/** Standard globals an expression may read without them being data fields. */
const GLOBALS = new Set([
  "undefined",
  "NaN",
  "Infinity",
  "globalThis",
  "Math",
  "JSON",
  "Intl",
  "Reflect",
  "Number",
  "String",
  "Boolean",
  "Symbol",
  "BigInt",
  "Object",
  "Array",
  "Date",
  "RegExp",
  "Map",
  "Set",
  "WeakMap",
  "WeakSet",
  "Error",
  "parseInt",
  "parseFloat",
  "isNaN",
  "isFinite",
  "encodeURI",
  "encodeURIComponent",
  "decodeURI",
  "decodeURIComponent"
]);

type TOccurrence = {
  readonly name: string;
  readonly start: number;
  readonly end: number;
  readonly shorthand: boolean;
};

export type TExpression = {
  /** Source text, as written in the template. */
  readonly source: string;
  /** Identifiers read from the enclosing scope (neither declared inside nor globals). */
  readonly free: ReadonlySet<string>;
  /** Source with the free identifiers renamed through `names` (others kept). */
  rewrite(names: ReadonlyMap<string, string>): string;
};

/** Whether `src` parses as one expression; `null` when it does not. */
function parseExpression(expressionSource: string): typescript.Expression | null {
  const file = typescript.createSourceFile(
    "expr.ts",
    `(${expressionSource}\n);`,
    typescript.ScriptTarget.Latest,
    true,
    typescript.ScriptKind.TS
  );
  const diagnostics =
    (file as unknown as { parseDiagnostics: readonly typescript.Diagnostic[] }).parseDiagnostics;
  if (diagnostics.length > 0 || file.statements.length !== 1) return null;
  const statement = file.statements[0];
  if (!typescript.isExpressionStatement(statement)) return null;
  return (statement.expression as typescript.ParenthesizedExpression).expression;
}

/** Names bound by a binding pattern or identifier. */
function boundNames(name: typescript.BindingName, into: Set<string>): void {
  if (typescript.isIdentifier(name)) {
    into.add(name.text);
    return;
  }
  for (const element of name.elements) {
    if (typescript.isBindingElement(element)) boundNames(element.name, into);
  }
}

/** Whether this identifier is a reference to a variable (not a property name, label, …). */
function isReference(id: typescript.Identifier): boolean {
  const parent = id.parent;
  if (typescript.isPropertyAccessExpression(parent) && parent.name === id) return false;
  if (typescript.isPropertyAssignment(parent) && parent.name === id) return false;
  if (
    (typescript.isMethodDeclaration(parent) || typescript.isGetAccessor(parent) ||
      typescript.isSetAccessor(parent)) &&
    parent.name === id
  ) return false;
  if (typescript.isBindingElement(parent) && parent.propertyName === id) return false;
  if (
    typescript.isParameter(parent) || typescript.isVariableDeclaration(parent) ||
    typescript.isBindingElement(parent)
  ) {
    return false;
  }
  if (
    (typescript.isFunctionExpression(parent) || typescript.isClassExpression(parent)) &&
    parent.name === id
  ) {
    return false;
  }
  if (typescript.isLabeledStatement(parent) || typescript.isBreakOrContinueStatement(parent)) {
    return false;
  }
  if (typescript.isQualifiedName(parent) || typescript.isTypeReferenceNode(parent)) return false;
  return true;
}

/**
 * Analyses an expression of the template. Returns `null` when it is not a
 * single JavaScript expression.
 */
export function analyzeExpression(source: string): TExpression | null {
  const expression = parseExpression(source);
  if (expression === null) return null;
  const offset = 1; // the leading "(" of the parsed text
  const occurrences: TOccurrence[] = [];

  const visit = (node: typescript.Node, declared: ReadonlySet<string>): void => {
    if (typescript.isTypeNode(node)) return;
    if (typescript.isFunctionLike(node)) {
      const inner = new Set(declared);
      if (
        (typescript.isFunctionExpression(node) || typescript.isClassExpression(node)) &&
        node.name !== undefined
      ) inner.add(node.name.text);
      for (const parameter of node.parameters) boundNames(parameter.name, inner);
      typescript.forEachChild(node, (child) => visit(child, inner));
      return;
    }
    if (typescript.isBlock(node)) {
      const inner = new Set(declared);
      for (const statement of node.statements) {
        if (typescript.isVariableStatement(statement)) {
          for (const declaration of statement.declarationList.declarations) {
            boundNames(declaration.name, inner);
          }
        }
      }
      typescript.forEachChild(node, (child) => visit(child, inner));
      return;
    }
    if (typescript.isIdentifier(node)) {
      if (isReference(node) && !declared.has(node.text) && !GLOBALS.has(node.text)) {
        occurrences.push({
          name: node.text,
          start: node.getStart() - offset,
          end: node.getEnd() - offset,
          shorthand: typescript.isShorthandPropertyAssignment(node.parent)
        });
      }
      return;
    }
    typescript.forEachChild(node, (child) => visit(child, declared));
  };
  visit(expression, new Set());

  const free = new Set(occurrences.map((occurrence) => occurrence.name));
  const trimmedStart = expression.getStart() - offset;
  const trimmedEnd = expression.getEnd() - offset;
  return {
    source,
    free,
    rewrite(names) {
      let out = "";
      let cursor = trimmedStart;
      for (const occurrence of occurrences) {
        const renamed = names.get(occurrence.name);
        if (renamed === undefined || renamed === occurrence.name) continue;
        out += source.slice(cursor, occurrence.start) +
          (occurrence.shorthand ? `${occurrence.name}: ${renamed}` : renamed);
        cursor = occurrence.end;
      }
      return out + source.slice(cursor, trimmedEnd);
    }
  };
}

/** Literal value of a constant attribute expression; `undefined` when it is dynamic. */
export function staticValue(source: string | boolean): string | boolean | undefined {
  if (typeof source === "boolean") return source;
  const expression = parseExpression(source);
  if (expression === null) return undefined;
  if (
    typescript.isStringLiteral(expression) || typescript.isNoSubstitutionTemplateLiteral(expression)
  ) {
    return expression.text;
  }
  if (typescript.isNumericLiteral(expression)) return String(Number(expression.text));
  if (expression.kind === typescript.SyntaxKind.TrueKeyword) return true;
  if (expression.kind === typescript.SyntaxKind.FalseKeyword) return false;
  return undefined;
}
