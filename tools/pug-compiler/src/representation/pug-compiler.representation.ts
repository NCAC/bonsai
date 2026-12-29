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

/** Reads the top level: the `//- @data` type, and the mixin definitions into the state. */
function readDeclarations(syntaxTree: TPugBlockNode, state: TRepresentationState): string | null {
  let dataType: string | null = null;
  for (const node of syntaxTree.nodes) {
    if ((node.type === "Comment" || node.type === "BlockComment") && !node.buffer) {
      const body = node.type === "BlockComment"
        ? [node.val, ...node.block.nodes.map((child) => (child.type === "Text" ? child.val : ""))]
          .join("")
        : node.val;
      const match = /^\s*@data\b([\s\S]*)$/.exec(body);
      if (match === null) continue;
      if (dataType !== null) {
        state.fail(
          "DUPLICATE_DATA",
          "The template declares its data type twice (//- @data).",
          node
        );
      }
      const type = match[1]!.trim();
      if (type === "") {
        state.fail(
          "EMPTY_DATA",
          "//- @data needs a TypeScript type, e.g. //- @data import(\"./cart\").TCartData",
          node
        );
      }
      dataType = type;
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
  return dataType;
}

export function buildRepresentation(
  syntaxTree: TPugBlockNode,
  options: TBuildOptions
): TTemplateRepresentation {
  const state = createRepresentationState(options);
  const dataType = readDeclarations(syntaxTree, state);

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
  return { dataType, root, fragments, usesSwitch, usesList };
}
