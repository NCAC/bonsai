import { BonsaiError } from "@bonsai/error";
import { type TResourceHandle, type TUnitContext, wasAdopted } from "@bonsai/kernel";
import type { TCheckedBinding } from "./view.template-check.types";

/** Confined local state of a View used by its projections (16.5); journaled, so a failed unit restores it (G7). */
export type TProjectionState = {
  /** Last output projected by each binding. */
  readonly projected: Map<string, unknown>;
  /** Nodes located by `setup()`, per container; read and written only at engagement (C.3). */
  readonly nodes: WeakMap<Element, unknown>;
  /** CSS selector of each UI key. */
  readonly selectors: Readonly<Record<string, string>>;
  /** Current local state of the part, frozen (ADR-17). */
  readonly local: () => unknown;
  /** Creation parameters of the part: the View's, or a Behavior's (`with()`). */
  readonly params: () => Readonly<Record<string, unknown>>;
};

/** Shallow equality of two projected outputs (5-rendu §7bis R4). */
function shallowEqual(first: unknown, second: unknown): boolean {
  if (Object.is(first, second)) return true;
  if (
    typeof first !== "object" || typeof second !== "object" || first === null || second === null
  ) return false;
  if (Array.isArray(first) !== Array.isArray(second)) return false;
  const firstKeys = Object.keys(first);
  const secondKeys = Object.keys(second);
  if (firstKeys.length !== secondKeys.length) return false;
  const firstRecord = first as Record<string, unknown>;
  const secondRecord = second as Record<string, unknown>;
  return firstKeys.every((key) =>
    Object.prototype.hasOwnProperty.call(secondRecord, key) &&
    Object.is(firstRecord[key], secondRecord[key])
  );
}

/** Identity of a Query asked with its parameters, for one pass; `null` when not comparable. */
function queryIdentity(query: string, parameters: unknown): string | null {
  try {
    return `${query}\u0000${String(JSON.stringify(parameters))}`;
  } catch {
    return null;
  }
}

/** Records the last projected output of a binding, undone if the unit fails (G7). */
function remember(
  context: TUnitContext,
  projected: Map<string, unknown>,
  key: string,
  data: unknown
): void {
  const had = projected.has(key);
  const previous = projected.get(key);
  projected.set(key, data);
  context.journal(() => {
    if (had) projected.set(key, previous);
    else projected.delete(key);
  });
}

/** Container of a binding at engagement: the part itself, or its UI key element. */
function containerOf(
  root: Element,
  key: string,
  selectors: Readonly<Record<string, string>>
): HTMLElement {
  if (key === "root") return root as HTMLElement;
  const selector = selectors[key]!;
  const element = root.querySelector(selector) as HTMLElement | null;
  if (element === null) {
    throw new BonsaiError(
      "UI_ELEMENT_NOT_FOUND",
      `UI element "${key}" not found with selector "${selector}" in the part`
    );
  }
  return element;
}

/**
 * One pass on bindings (ADR-26): Query (once per Query and parameters),
 * `select`, skip when shallow-equal to the last projected output, then a
 * prepared projection (C.3). At creation the content is created instead.
 * A binding that declares `local` keys reads the local state (ADR-17): as the
 * second argument of `params` and `select`, or as its data when it has no Query.
 */
export function projectBindings(parameters: {
  context: TUnitContext;
  bindings: readonly TCheckedBinding[];
  creation: boolean;
  state: TProjectionState;
  part?: TResourceHandle;
}): void {
  const { context, bindings, creation, state } = parameters;
  const part = parameters.part ?? context.resolve(context.designation()!);
  const results = new Map<string, unknown>();
  for (const binding of bindings) {
    let data: unknown = undefined;
    const readsLocal = binding.local.length > 0;
    const local = readsLocal ? state.local() : undefined;
    if (binding.query === null) {
      if (readsLocal) data = binding.select === null ? local : binding.select(local);
    } else {
      const { namespace, name, key } = binding.query;
      const viewParameters = state.params();
      const queryParameters = typeof binding.params === "function"
        ? (binding.params as (...arguments_: unknown[]) => unknown)(
          ...(readsLocal ? [viewParameters, local] : [viewParameters])
        )
        : binding.params;
      const identity = queryIdentity(key, queryParameters);
      let result: unknown;
      if (identity !== null && results.has(identity)) {
        result = results.get(identity);
      } else {
        result = context.query(
          namespace,
          name,
          queryParameters
        );
        if (identity !== null) results.set(identity, result);
      }
      data = binding.select === null
        ? result
        : readsLocal
        ? binding.select(result, local)
        : binding.select(result);
    }
    if (!creation && shallowEqual(state.projected.get(binding.key), data)) continue;
    remember(
      context,
      state.projected,
      binding.key,
      data
    );
    const { template } = binding;
    context.project(
      part,
      `templates.${binding.key}`,
      (root) => {
        const container = containerOf(
          root,
          binding.key,
          state.selectors
        );
        if (creation) {
          // ADR-24 H1, H2, H4: on a part rendered by the server, the nodes are located,
          // then projected with the same data — no visible change if they did not move.
          if (wasAdopted(root)) {
            const located = template.setup(container);
            state.nodes.set(container, located);
            template.project(located, data);
            return;
          }
          container.replaceChildren(template.create(data));
          state.nodes.set(container, template.setup(container));
          return;
        }
        let nodes = state.nodes.get(container);
        if (nodes === undefined) {
          nodes = template.setup(container);
          state.nodes.set(container, nodes);
        }
        template.project(nodes, data);
      }
    );
  }
}
