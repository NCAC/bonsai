import { BonsaiError } from "@bonsai/error";
import { BonsaiNamespaceError, type TFeatureDependencies } from "@bonsai/feature";
import {
  AdapterBase,
  ScopedAdapter,
  type TAdapterClass,
  type TAdapterDependencies,
  type TAdapterInstance,
  type TAdapterParams,
  type THostClaim
} from "@bonsai/host";

/**
 * The adapters of an Application (ADR-36): classes of single instance, and
 * instances declared by `with` or `scope`. Resolved and checked before any
 * side effect, so that a misdeclared host never reaches the kernel.
 */

/** What `adapters` accepts: a class of single instance, or a declared instance. */
export type TApplicationAdapter = TAdapterClass | TAdapterInstance;

/** An adapter ready to be described to the kernel. */
export type TResolvedAdapter = {
  readonly instance: AdapterBase<never, never, never, never, never, never>;
  readonly category: string;
  readonly namespace: string;
  readonly params: TAdapterParams;
};

const isInstance = (adapter: TApplicationAdapter): adapter is TAdapterInstance =>
  "adapter" in adapter;
const isScoped = (adapter: TAdapterClass): boolean => adapter.prototype instanceof ScopedAdapter;

/**
 * Resolves the declared adapters and checks the host as a whole.
 *
 * @throws BonsaiError `NOT_AN_ADAPTER` — a class that does not extend the base of `@bonsai/host`
 * @throws BonsaiError `SCOPE_REQUIRED` — a category of several instances listed without `scope`
 * @throws BonsaiError `DUPLICATE_ADAPTER` — two instances of a category of single instance (A5.d, D7)
 * @throws BonsaiError `DUPLICATE_NAMESPACE` — two adapters with the same namespace
 * @throws BonsaiError `OVERLAPPING_PERIMETERS` — a perimeter extends another of its category (A1)
 */
export function resolveAdapters(adapters: readonly TApplicationAdapter[]): TResolvedAdapter[] {
  const resolved = adapters.map((declared): TResolvedAdapter & { readonly scoped: boolean } => {
    const adapter = isInstance(declared) ? declared.adapter : declared;
    if (!(adapter.prototype instanceof AdapterBase)) {
      throw new BonsaiError(
        "NOT_AN_ADAPTER",
        `${
          (adapter as { name?: string }).name ?? "this class"
        } is not an adapter of the host: extend a class of @bonsai/host (ADR-36)`
      );
    }
    const scoped = isScoped(adapter);
    if (scoped && !isInstance(declared)) {
      throw new BonsaiError(
        "SCOPE_REQUIRED",
        `the adapters of the category "${adapter.category}" have several instances: declare each with \`${adapter.name}.scope(namespace, params)\``
      );
    }
    return {
      instance: new (adapter as unknown as new () => TResolvedAdapter["instance"])(),
      category: adapter.category,
      namespace: isInstance(declared)
        ? declared.namespace
        : (adapter as unknown as { channel: { namespace: string } }).channel.namespace,
      params: isInstance(declared) ? declared.params : {},
      scoped
    };
  });

  const categories = new Set<string>();
  const namespaces = new Set<string>();
  const perimeters = new Map<string, Array<{ namespace: string; perimeter: string }>>();
  for (const { instance, category, namespace, params, scoped } of resolved) {
    if (!scoped && categories.has(category)) {
      throw new BonsaiError(
        "DUPLICATE_ADAPTER",
        `two adapters of the category "${category}": a source of the host is admitted by one instance only (A5.d, D7)`
      );
    }
    categories.add(category);
    if (namespaces.has(namespace)) {
      throw new BonsaiError(
        "DUPLICATE_NAMESPACE",
        `two adapters are declared under the namespace "${namespace}"`
      );
    }
    namespaces.add(namespace);
    if (!scoped) continue;
    const perimeter = (instance.constructor as typeof ScopedAdapter).perimeter(params);
    const known = perimeters.get(category) ?? [];
    const overlapping = known.find((other) =>
      other.perimeter.startsWith(perimeter) || perimeter.startsWith(other.perimeter)
    );
    if (overlapping !== undefined) {
      throw new BonsaiError(
        "OVERLAPPING_PERIMETERS",
        `the perimeters "${overlapping.perimeter}" (${overlapping.namespace}) and "${perimeter}" (${namespace}) ` +
          `of the category "${category}" overlap: no prefix may extend another (A1)`
      );
    }
    perimeters.set(category, [...known, { namespace, perimeter }]);
  }
  return resolved.map(({ instance, category, namespace, params }) => ({
    instance,
    category,
    namespace,
    params
  }));
}

/**
 * B.2, B.3, ADR-37 — what a root reserves on its host for its adapters: the
 * categories of one instance per host, and the perimeters of its instances.
 */
export function hostClaims(adapters: readonly TResolvedAdapter[]): THostClaim[] {
  return adapters.map(({ instance, category, namespace, params }) => {
    const adapter = instance.constructor as TAdapterClass;
    return {
      category,
      namespace,
      perHost: adapter.perHost,
      perimeter: isScoped(adapter)
        ? (adapter as unknown as typeof ScopedAdapter).perimeter(params)
        : null
    };
  });
}

/**
 * I70 — every dependency of an adapter names a Channel of the root.
 *
 * @throws BonsaiNamespaceError `NAMESPACE_UNKNOWN_REFERENCE`
 */
export function checkAdapterDependencies(
  adapters: readonly TResolvedAdapter[],
  known: ReadonlySet<string>
): void {
  for (const { instance, namespace } of adapters) {
    const { listens = [], queries = [], triggers = [] } = instance
      .dependencies as TAdapterDependencies;
    for (const token of [...listens, ...queries, ...triggers]) {
      if (!known.has(token.namespace)) {
        throw new BonsaiNamespaceError(
          "NAMESPACE_UNKNOWN_REFERENCE",
          `Adapter "${namespace}" declares unknown channel "${token.namespace}". ` +
            `Known namespaces: ${[...known].join(", ")}`
        );
      }
    }
  }
}

/**
 * ADR-36, A4.b — a Feature reaches adapters only under `adapters`, and only
 * adapters of the domain; a Feature's Channel is never under `adapters`.
 * Rechecked here: a cast could defeat the types (I66).
 *
 * @throws BonsaiError `ADAPTER_OUTSIDE_ADAPTERS`, `NOT_A_DOMAIN_ADAPTER`
 */
export function checkFeatureAdapterReferences(
  feature: string,
  dependencies: TFeatureDependencies,
  adapters: readonly TResolvedAdapter[]
): void {
  const parts = new Map(
    adapters.map((
      { instance, namespace }
    ) => [namespace, (instance.constructor as TAdapterClass).part])
  );
  const { listens = [], queries = [], adapters: declared = {} } = dependencies;
  for (const token of [...listens, ...queries]) {
    if (parts.has(token.namespace)) {
      throw new BonsaiError(
        "ADAPTER_OUTSIDE_ADAPTERS",
        `Feature "${feature}" declares the adapter "${token.namespace}" outside \`adapters\`. ` +
          `Declare it under \`adapters.listens\`, \`adapters.queries\` or \`adapters.triggers\`.`
      );
    }
  }
  const { listens: heard = [], queries: asked = [], triggers = [] } = declared;
  for (const token of [...heard, ...asked, ...triggers]) {
    const part = parts.get(token.namespace);
    if (part !== undefined && part !== "domain") {
      throw new BonsaiError(
        "NOT_A_DOMAIN_ADAPTER",
        `Feature "${feature}" declares "${token.namespace}", an adapter of the user interface. ` +
          `A Feature reaches only the adapters of the domain (A4.b).`
      );
    }
    if (part === undefined) {
      throw new BonsaiError(
        "NOT_A_DOMAIN_ADAPTER",
        `Feature "${feature}" declares "${token.namespace}" under \`adapters\`, which is not an adapter of this application.`
      );
    }
  }
}
