/**
 * Pug AST → intermediate representation of a projection template.
 *
 * The IR splits the template into **fragments**: the root, the body of each
 * `each` (one per item) and each branch of an `if` chain. A fragment has one
 * evaluator: a pure function of its parameters (`$data` and the variables in
 * scope) returning every dynamic value of the fragment as a numbered slot.
 * Mixins are inlined: their parameters become locals of the fragment where
 * they are called, under unique names.
 */
import type { TBuildOptions, TTemplateRepresentation } from "../pug-compiler.representation.types";
import type { TPugBlockNode } from "../pug/pug.types";
import { checkLists } from "./pug-compiler.representation-element";
import {
  createRepresentationState,
  type TContext,
  type TPending,
  type TPugLoc,
  type TRepresentationState
} from "./pug-compiler.representation-state";
import { flush, walk } from "./pug-compiler.representation-walk";

/** What the top level of a template declares: its data type and its runtime module. */
type TDeclarations = { readonly dataType: string | null; readonly runtime: string | null };

/** The text of a comment that is not buffered (`//-`), or `null`. */
function silentCommentText(node: TPugBlockNode["nodes"][number]): string | null {
  if ((node.type !== "Comment" && node.type !== "BlockComment") || node.buffer) return null;
  return node.type === "BlockComment"
    ? [node.val, ...node.block.nodes.map((child) => (child.type === "Text" ? child.val : ""))].join(
      ""
    )
    : node.val;
}

/**
 * Reads one pragma `//- @<name> <value>`: its value, or `null` when the comment
 * is another one. Declared twice, or without a value, the template is refused.
 */
function readPragma(
  name: "data" | "runtime",
  body: string,
  current: string | null,
  failure: { state: TRepresentationState; node: TPugBlockNode["nodes"][number]; example: string }
): string | null {
  const match = new RegExp(`^\\s*@${name}\\b([\\s\\S]*)$`).exec(body);
  if (match === null) return current;
  const { state, node, example } = failure;
  const code = name.toUpperCase();
  if (current !== null) {
    state.fail(
      `DUPLICATE_${code}`,
      `The template declares its ${
        name === "data" ? "data type" : "runtime module"
      } twice (//- @${name}).`,
      node
    );
  }
  const value = match[1]!.trim();
  if (value === "") {
    state.fail(
      `EMPTY_${code}`,
      `//- @${name} needs ${example}`,
      node
    );
  }
  return value;
}

/** Reads the top level: the `//- @data` type, the `//- @runtime` module, and the mixin definitions into the state. */
function readDeclarations(syntaxTree: TPugBlockNode, state: TRepresentationState): TDeclarations {
  let dataType: string | null = null;
  let runtime: string | null = null;
  for (const node of syntaxTree.nodes) {
    const body = silentCommentText(node);
    if (body !== null) {
      dataType = readPragma(
        "data",
        body,
        dataType,
        { state, node, example: "a TypeScript type, e.g. //- @data import(\"./cart\").TCartData" }
      );
      runtime = readPragma(
        "runtime",
        body,
        runtime,
        { state, node, example: "a module, e.g. //- @runtime @bonsai/core" }
      );
    } else if (node.type === "Mixin" && !node.call) {
      if (state.definitions.has(node.name)) {
        state.fail(
          "DUPLICATE_MIXIN",
          `Mixin "${node.name}" is defined twice.`,
          node
        );
      }
      state.definitions.set(node.name, node);
    }
  }
  return { dataType, runtime };
}

export function buildRepresentation(
  syntaxTree: TPugBlockNode,
  options: TBuildOptions
): TTemplateRepresentation {
  const state = createRepresentationState(options);
  const { dataType, runtime } = readDeclarations(syntaxTree, state);

  const root = state.newFragment("root", []);
  const rootContext: TContext = {
    state,
    fragment: root,
    environment: new Map(),
    available: [],
    mixins: [],
    caller: null
  };
  const pending: TPending = { parts: [] };
  walk(
    syntaxTree.nodes,
    rootContext,
    root.nodes,
    pending
  );
  flush(
    root.nodes,
    pending,
    rootContext
  );
  checkLists(state, root.nodes);

  if (dataType === null && state.firstField !== null) {
    const { name, at } = state.firstField as { name: string; at: TPugLoc };
    state.fail(
      "NO_DATA_TYPE",
      `The template reads "${name}" but declares no data type: add //- @data <type> at the top.`,
      at
    );
  }
  const { fragments, usesSwitch, usesList } = state;
  return { dataType, runtime, root, fragments, usesSwitch, usesList };
}
