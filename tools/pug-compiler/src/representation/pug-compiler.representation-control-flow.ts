/**
 * `if` chains and `each` lists: each branch and each list body becomes a
 * child fragment; an item gets its key, computed without the index.
 */
import type {
  TElement,
  TFragment,
  TKey,
  TList,
  TSwitch,
  TVariable
} from "../pug-compiler.representation.types";
import type { TPugAnyNode, TPugBlockNode } from "../pug/pug.types";
import type {
  TContext,
  TPending,
  TPugLoc,
  TRepresentationState
} from "./pug-compiler.representation-state";
import { flush, walk } from "./pug-compiler.representation-walk";

const KEY_ATTRIBUTES = ["data-item-id", "data-key"] as const;

export const conditional = (
  node: Extract<TPugAnyNode, { type: "Conditional" }>,
  context: TContext
): TSwitch => {
  const { state } = context;
  state.usesSwitch = true;
  const tests: string[] = [];
  const fields = new Set<string>();
  const branches: TFragment[] = [];
  let current: Extract<TPugAnyNode, { type: "Conditional" }> | TPugBlockNode | null = node;
  while (current !== null) {
    const block: TPugBlockNode = current.type === "Conditional" ? current.consequent : current;
    if (current.type === "Conditional") {
      const compiled = state.compile(
        current.test,
        context,
        current
      );
      for (const field of compiled.fields) fields.add(field);
      tests.push(compiled.code);
    }
    branches.push(fragmentOf(
      "branch",
      block.nodes,
      context,
      [],
      block
    ));
    current = current.type === "Conditional" ? current.alternate : null;
  }
  const hasElse = branches.length > tests.length;
  let code = hasElse ? String(tests.length) : "-1";
  for (let index = tests.length - 1; index >= 0; index--) {
    code = `(${tests[index]}) ? ${index} : ${code}`;
  }
  return {
    kind: "switch",
    id: `i${state.nextSlot()}`,
    slot: state.addSlot(context, { code, fields }),
    branches
  };
};

export const list = (node: Extract<TPugAnyNode, { type: "Each" }>, context: TContext): TList => {
  const { state } = context;
  state.usesList = true;
  if (node.alternate !== null && node.alternate !== undefined) {
    state.fail(
      "EACH_ELSE",
      "each … else is not supported: use if items.length / else around the list.",
      node
    );
  }
  const source = state.compile(
    node.obj,
    context,
    node
  );
  const slot = state.addSlot(context, source);
  const item: TVariable = {
    id: state.unique(node.val),
    type: `$Item<ReturnType<typeof $e${context.fragment.index}>["${slot}"]>`
  };
  const index: TVariable = { id: state.unique(node.key ?? "index"), type: "number" };
  const names: [string, string][] = [[node.val, item.id]];
  if (node.key !== null) names.push([node.key, index.id]);
  const body = fragmentOf(
    "item",
    node.block.nodes,
    context,
    [item, index],
    node,
    names
  );
  return {
    kind: "list",
    id: `l${slot.slice(1)}`,
    slot,
    body,
    line: node.line,
    column: node.column ?? 0
  };
};

/** Builds a child fragment receiving every variable available here. */
const fragmentOf = (
  kind: "item" | "branch",
  nodes: readonly TPugAnyNode[],
  context: TContext,
  extra: TVariable[],
  at: TPugLoc,
  names: [string, string][] = []
): TFragment => {
  const { state } = context;
  const params = [...context.available, ...extra];
  const fragment = state.newFragment(kind, params);
  const environment = new Map(context.environment);
  for (const [name, id] of names) environment.set(name, id);
  const child: TContext = {
    state,
    fragment,
    environment: environment,
    available: [...params],
    mixins: context.mixins,
    caller: context.caller
  };
  const pending: TPending = { parts: [] };
  walk(
    nodes,
    child,
    fragment.nodes,
    pending
  );
  flush(
    fragment.nodes,
    pending,
    child
  );
  if (kind === "branch") {
    const nested = fragment.nodes.find((candidate): candidate is TList =>
      candidate.kind === "list"
    );
    if (nested !== undefined) {
      state.fail(
        "EACH_IN_BRANCH",
        "An each directly under if/else needs a parent element: wrap it.",
        nested
      );
    }
  } else {
    const root = fragment.nodes[0];
    if (fragment.nodes.length !== 1 || root === undefined || root.kind !== "element") {
      state.fail(
        "EACH_SINGLE_ROOT",
        "The body of an each must be exactly one element, the item root.",
        at
      );
    }
    fragment.key = keyOf(state, {
      root: root as TElement,
      fragment,
      indexId: extra[1]!.id,
      at
    });
  }
  return fragment;
};

const keyOf = (
  state: TRepresentationState,
  { root, fragment, indexId, at }: {
    root: TElement;
    fragment: TFragment;
    indexId: string;
    at: TPugLoc;
  }
): TKey => {
  const keyAttribute = KEY_ATTRIBUTES.find((name) =>
    root.dynamicAttributes.some((dynamic) => dynamic.name === name)
  );
  if (keyAttribute === undefined) {
    const fixed = root.attributes.some((attribute) =>
      (KEY_ATTRIBUTES as readonly string[]).includes(attribute.name)
    );
    state.fail(
      "EACH_KEY",
      fixed
        ? "The key of an item must depend on the item: data-item-id=item.id, not a constant."
        : "List item requires a key for reconciliation: add data-item-id=… (or data-key=…) on the item root.",
      { line: root.line, column: at.column }
    );
  }
  const keyBinding = root.dynamicAttributes.find((dynamic) => dynamic.name === keyAttribute)!;
  root.dynamicAttributes.splice(root.dynamicAttributes.indexOf(keyBinding), 1);
  root.key = keyBinding;
  const code = fragment.slots.find((slot) => slot.id === keyBinding.slot)!.code;
  // Locals the key depends on, transitively; the key never depends on the index.
  const slotDescription = state.slotDescriptions.get(keyBinding.slot)!;
  const needed = new Set<string>();
  const visit = (id: string): void => {
    if (needed.has(id)) return;
    if (id === indexId) {
      state.fail(
        "KEY_USES_INDEX",
        "The key of an item cannot depend on its index: use a stable property of the item.",
        { line: root.line }
      );
    }
    const local = fragment.locals.find((local) => local.id === id);
    if (local === undefined) return;
    needed.add(id);
    for (const reference of local.references) visit(reference);
  };
  for (const reference of slotDescription.references) visit(reference);
  const locals = fragment.locals.filter((local) => needed.has(local.id));
  const fields = new Set(slotDescription.fields);
  for (const local of locals) for (const field of local.fields) fields.add(field);
  return { attribute: keyAttribute, code, locals, fields };
};
