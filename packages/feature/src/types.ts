/**
 * @bonsai/feature — Types & runtime helpers
 *
 * Implements:
 *   - ADR-08: authority, uniqueness and conformity of Feature namespaces.
 *   - ADR-14: modular consumer contract — Feature-grouped `TFeatureContract`
 *     + flattening helpers (`TFlatListens`, `TFlatTriggers`, `TFlatQueries`)
 *     + payload extractors (`TEventPayloadFor`, `TCommandPayloadFor`,
 *     `TQueryParamsFor`, `TQueryResultFor`) + `TChannelCallbacks`
 *     (required handlers derived from the contract).
 *
 * This module has three roles:
 *   1. Compile-time types (`CamelCaseNamespace<TName>`, `StrictManifest<TManifest>`,
 *      `ValidatedManifest<TManifest>`) encoding invariants I68–I72.
 *   2. The framework constant `RESERVED_NAMESPACES` (I71) — not configurable
 *      by the application.
 *   3. A runtime safety net (`assertValidNamespace`, `BonsaiNamespaceError`)
 *      for when compile-time checks are bypassed (`as any` cast, plain JS,
 *      dynamic manifest).
 *
 * Invariants covered:
 *   I21          — unique, flat camelCase namespace; Application re-validates
 *                  format + reserved names at bootstrap
 *   I57          — `local` is reserved (ADR-17)
 *   I68          — the namespace is carried by the manifest, not by a `static`
 *   I69          — the manifest is the single source of truth for identity
 *   I70          — every reference to an external namespace MUST be validated
 *   I71          — `RESERVED_NAMESPACES` is a framework constant
 *   I72          — `TSelfNamespace` must match the manifest key
 *   I81 (ADR-14) — `get features()` is the runtime source of truth
 *   I82 (ADR-14) — `implements TViewCallbacks<TContract>` enforces the handlers
 *   I83 (ADR-14) — reusable modular `T{Component}Contract` pattern
 *   I87 (ADR-14) — object key ≡ namespace of the referenced Feature
 *   I88 (ADR-14) — Contract/Callbacks symmetry
 *
 * @packageDocumentation
 */

import type { Entity, TEntityState, TJsonSerializable, TEntityEvent, TEntityRecipe, TMutationParams } from "@bonsai/entity";
import type { TCausalContext, TChannelDefinition, TChannelToken } from "@bonsai/kernel";
import type { CamelCase, UnionToIntersection } from "@bonsai/types";
import { BonsaiError } from "@bonsai/error";
import type { Feature } from "./bonsai-feature";

// ─── Reserved words (I71, ADR-17) ─────────────────────────────────────────

/**
 * Namespaces reserved by the framework — forbidden to application Features.
 *
 *   - `local`  : localState key in namespaced data (I57, ADR-17)
 *   - `router` : framework navigation Feature, instantiated by Application (I28, ADR-13)
 *
 * Non-configurable framework constant. Any future extension changes this
 * constant and propagates through the derived types (I71).
 */
export const RESERVED_NAMESPACES = ["local", "router"] as const;

/** Union of the reserved namespaces (derived from the constant). */
export type ReservedNamespace = (typeof RESERVED_NAMESPACES)[number];

// ─── Compile-time camelCase enforcement ─────────────────────────────────────

/**
 * Local alias of `CamelCase` (ADR-08 — `CamelCaseNamespace<TName>`).
 *
 * The generic type lives in `@bonsai/types` (reusable). This alias makes its
 * role explicit in the "Feature namespace" context, as named by the ADR.
 */
export type CamelCaseNamespace<TName extends string> = CamelCase<TName>;

// ─── Manifest types (ADR-08) ────────────────────────────────────

/**
 * Manifest filter: drops reserved keys at compile time.
 *
 * `ValidatedManifest<TManifest>` removes the entries whose key is in
 * `RESERVED_NAMESPACES`. Combined with `StrictManifest<TManifest>`, it guarantees no
 * application Feature takes a framework namespace.
 */
export type ValidatedManifest<TManifest> = {
  [Namespace in keyof TManifest as Namespace extends ReservedNamespace ? never : Namespace]: TManifest[Namespace];
};

/**
 * Structural type of the application value-manifest.
 *
 * For each key `Namespace` of the type-manifest `TManifest`:
 *   - `Namespace` must be flat camelCase (otherwise `never` → `satisfies` error)
 *   - `Namespace` must not be reserved (otherwise `never`)
 *   - The value must be a constructor taking `Namespace` as namespace AND producing
 *     a `Feature<any, Namespace>` — this is what forces `TSelfNamespace === Namespace` at compile
 *     time (I72).
 *
 * Application-side usage:
 *
 * ```ts
 * const features = {
 *   cart: CartFeature,        // ✅
 *   user: UserFeature,        // ✅
 *   // local: BadFeature,     // ❌ never (reserved)
 *   // Cart: CartFeature,     // ❌ never (PascalCase)
 *   // user: CartFeature,     // ❌ TSelfNamespace "cart" ≠ "user"
 * } satisfies StrictManifest<AppManifest>;
 * ```
 */

/**
 * Compile-time constraint on a Feature class that can be registered in a manifest.
 *
 * Requires (ADR-09, I95):
 *   - A `(namespace: TNamespace) => Feature<…, TChannel, TNamespace>` constructor — forces
 *     `TSelfNamespace === TNamespace` (I72).
 *   - A static `channel: TChannelToken<TChannel, TNamespace>` member — presence AND
 *     `channel.namespace === TNamespace` alignment at compile time (I73/I74/I22).
 *
 * **Handler coverage is NOT enforced here** (ADR-09): a type-only manifest
 * with `unknown` values (ADR-08) cannot yield `TChannel` per key, so no handler
 * inference is possible at the manifest. Coverage is guaranteed by I92
 * (`implements TFeatureCallbacks` on each class — same as View, ADR-14),
 * strictly at compile time: unlike View (I82), there is no runtime safety
 * net on the Feature side — see feature.md §3bis.
 *
 * @example
 * ```ts
 * // ✅ CartFeature satisfies TStrictFeatureClass<"cart">
 * // ❌ Class without a static channel → compile error
 * // ❌ channel.namespace ≠ "cart" → compile error
 * ```
 */
export type TStrictFeatureClass<
  TNamespace extends string,
  TChannel extends TChannelDefinition = TChannelDefinition
> = (new (
  namespace: TNamespace
) => Feature<Entity<TJsonSerializable>, TChannel, TNamespace>) & {
  readonly channel: TChannelToken<TChannel, TNamespace>;
};

export type StrictManifest<TManifest> = {
  [Namespace in keyof TManifest & string]: Namespace extends CamelCaseNamespace<Namespace>
    ? Namespace extends ReservedNamespace
      ? never
      : TStrictFeatureClass<Namespace, TChannelDefinition>
    : never;
};

// ─── Typed error (ADR-08 — runtime safety net) ──────────────────

/**
 * Stable error codes for namespace invariant violations.
 *
 * `NAMESPACE_DUPLICATE` is theoretically impossible with a manifest (TS1117
 * catches it), but the runtime safety net still raises it in case the
 * manifest is built dynamically.
 */
export type TBonsaiNamespaceErrorCode =
  | "NAMESPACE_INVALID_FORMAT"
  | "NAMESPACE_RESERVED"
  | "NAMESPACE_DUPLICATE"
  | "NAMESPACE_UNKNOWN_REFERENCE"
  | "FEATURE_MISSING_CHANNEL"
  | "FEATURE_CHANNEL_NAMESPACE_MISMATCH"
  | "FEATURE_DEPENDENCY_NOT_QUERIED";

/**
 * Manifest violation detected at runtime (phases 0a–0c, ADR-08).
 *
 * A `BonsaiError` (ADR-05): codes are stable and meant to be matched by consumers.
 */
export class BonsaiNamespaceError extends BonsaiError {
  override readonly name: string = "BonsaiNamespaceError";
  declare readonly code: TBonsaiNamespaceErrorCode;

  constructor(code: TBonsaiNamespaceErrorCode, message: string) {
    super(code, message);
  }
}

// ─── Runtime safety net ─────────────────────────────────────────────────────

const CAMEL_CASE_REGEX = /^[a-z][a-zA-Z]*$/;

// ─── Modular consumer pattern (ADR-14) ────────────────────────────────────

/**
 * Minimal structural constraint on any Feature a consumer component
 * (View, Composer, Behavior) can reference.
 *
 * In practice `typeof CartFeature` (a constructor with `static readonly channel`)
 * satisfies it. The Channel stays private — only its token is exposed.
 *
 * I80 — no consumer references `TChannelToken` directly.
 */
export type TFeatureRef<
  TChannel extends TChannelDefinition = TChannelDefinition,
  TNamespace extends string = string
> = { readonly channel: TChannelToken<TChannel, TNamespace> };

/**
 * `TFeatureRef` constrained to a given namespace (ADR-14, I87).
 *
 * Used by `TFeatureContract` so that the object key (`cart`, `user`) matches
 * the namespace of the referenced Feature:
 *
 * ```ts
 * const features = {
 *   cart: { feature: UserFeature, ... },  // "cart" ≠ "user"
 * } satisfies TFeatureContract;
 * ```
 *
 * Known gap (ADR-14): TypeScript does not check the index signature per key
 * at the `satisfies`; the mismatch is only rejected at use sites, where the
 * extractors resolve to `never`.
 */
export type TFeatureRefForNS<TNamespace extends string> = TFeatureRef<
  TChannelDefinition,
  TNamespace
>;

/**
 * Feature contract module — Feature-grouped (ADR-14).
 *
 * One entry per consumed Feature. The object key MUST match the namespace of
 * the Feature referenced by `feature` (`TFeatureRefForNS<TNamespace>` — I87).
 *
 * For each Feature:
 *   - `feature`  : runtime ref (`typeof XxxFeature`) — channel/events/
 *                  commands/queries are extracted through its token
 *   - `listens`  : event names without namespace prefix (the key IS the namespace)
 *   - `triggers` : command names without namespace prefix
 *   - `queries`  : query names without namespace prefix
 *
 * Known gap (ADR-14): the three lists are typed `readonly string[]`, so a
 * typo is not caught here. In `triggers`/`queries` it surfaces at the call
 * site (payload `never`); in `listens` it compiles and the handler is never
 * called.
 *
 * Usage:
 *
 * ```ts
 * const cartViewFeatures = {
 *   cart: {
 *     feature:  CartFeature,
 *     listens:  ["itemAdded"]  as const,
 *     triggers: ["addItem"]    as const,
 *     queries: []             as const,
 *   },
 *   user: {
 *     feature:  UserFeature,
 *     listens:  ["profileUpdated"] as const,
 *     triggers: []                 as const,
 *     queries: ["getProfile"]     as const,
 *   },
 * } satisfies TFeatureContract;
 * ```
 *
 * I81 — runtime source of truth of the consumer component.
 * I83 — module reused by View / Composer / Behavior.
 * I87 — key ≡ namespace (checked at use sites).
 */
export type TFeatureContract = {
  readonly [Namespace in string]: {
    readonly feature: TFeatureRefForNS<Namespace>;
    readonly listens: readonly string[];
    readonly triggers: readonly string[];
    readonly queries: readonly string[];
  };
};

// ─── Flattening helpers (flat prefixed keys) ─────────────────────────────────

/**
 * Flattens every `listens` of the contract into a union of `"ns:event"` keys.
 *
 * @example
 *   TFlatListens<{ cart: { listens: ["itemAdded"] }; user: { listens: ["profileUpdated"] } }>
 *   → "cart:itemAdded" | "user:profileUpdated"
 */
export type TFlatListens<TContract extends TFeatureContract> = {
  [Namespace in keyof TContract & string]: TContract[Namespace]["listens"][number] extends infer EventName
    ? EventName extends string
      ? `${Namespace}:${EventName}`
      : never
    : never;
}[keyof TContract & string];

/** Flattens every `triggers` into a union of `"ns:cmd"` keys. */
export type TFlatTriggers<TContract extends TFeatureContract> = {
  [Namespace in keyof TContract & string]: TContract[Namespace]["triggers"][number] extends infer CommandName
    ? CommandName extends string
      ? `${Namespace}:${CommandName}`
      : never
    : never;
}[keyof TContract & string];

/**
 * Minimal contract needed to ask Queries: a Feature reference and its `queries`.
 * A Composer (no `triggers`, D12) satisfies it as much as a View does.
 */
export type TQueryableContract = {
  readonly [Namespace in string]: {
    readonly feature: TFeatureRefForNS<Namespace>;
    readonly queries: readonly string[];
  };
};

/** Flattens every `queries` into a union of `"ns:req"` keys. */
export type TFlatQueries<TContract extends TQueryableContract> = {
  [Namespace in keyof TContract & string]: TContract[Namespace]["queries"][number] extends infer QueryName
    ? QueryName extends string
      ? `${Namespace}:${QueryName}`
      : never
    : never;
}[keyof TContract & string];

// ─── Payload extractors from a flat prefixed key ────────────────────────────

/**
 * Payload of an event from a `"ns:event"` key and the Feature contract.
 *
 * Resolution:
 *   1. Splits `TKey` into `${Namespace}:${EventName}` with a template literal.
 *   2. Extracts the Channel definition `Definition` through the static token.
 *   3. Reads `Definition["events"][EventName]`.
 */
export type TEventPayloadFor<
  TContract extends TFeatureContract,
  TKey extends string
> = TKey extends `${infer Namespace}:${infer EventName}`
  ? Namespace extends keyof TContract
    ? TContract[Namespace]["feature"]["channel"] extends TChannelToken<infer Definition, Namespace>
      ? EventName extends keyof Definition["events"]
        ? Definition["events"][EventName]
        : never
      : never
    : never
  : never;

/** Payload of a command from a `"ns:cmd"` key. */
export type TCommandPayloadFor<
  TContract extends TFeatureContract,
  TKey extends string
> = TKey extends `${infer Namespace}:${infer CommandName}`
  ? Namespace extends keyof TContract
    ? TContract[Namespace]["feature"]["channel"] extends TChannelToken<infer Definition, Namespace>
      ? CommandName extends keyof Definition["commands"]
        ? Definition["commands"][CommandName]
        : never
      : never
    : never
  : never;

/** Params of a request from a `"ns:req"` key. */
export type TQueryParamsFor<
  TContract extends TQueryableContract,
  TKey extends string
> = TKey extends `${infer Namespace}:${infer QueryName}`
  ? Namespace extends keyof TContract
    ? TContract[Namespace]["feature"]["channel"] extends TChannelToken<infer Definition, Namespace>
      ? QueryName extends keyof Definition["queries"]
        ? Definition["queries"][QueryName]["params"]
        : never
      : never
    : never
  : never;

/** Result of a request from a `"ns:req"` key. */
export type TQueryResultFor<
  TContract extends TQueryableContract,
  TKey extends string
> = TKey extends `${infer Namespace}:${infer QueryName}`
  ? Namespace extends keyof TContract
    ? TContract[Namespace]["feature"]["channel"] extends TChannelToken<infer Definition, Namespace>
      ? QueryName extends keyof Definition["queries"]
        ? Definition["queries"][QueryName]["result"]
        : never
      : never
    : never
  : never;

// ─── Channel handlers (I48 channel) ──────────────────────────────────────────

/**
 * Derives the channel handler name from a namespace + event name.
 * I48 channel convention: `on{Namespace}{EventName}Event` (the `Event` suffix
 * avoids collisions with DOM handlers, ADR-14).
 *
 * @example
 *   TChannelHandlerName<"cart", "itemAdded">  → "onCartItemAddedEvent"
 */
export type TChannelHandlerName<
  TNamespace extends string,
  TEventName extends string
> = `on${Capitalize<TNamespace>}${Capitalize<TEventName>}Event`;

/**
 * Channel handlers REQUIRED by a `TFeatureContract` — one per event declared
 * in each Feature's `listens`.
 *
 * Contract/Callbacks symmetry (ADR-14, I88): for every entry of
 * `features[Namespace].listens`, the compiler requires an `on{Namespace}{EventName}Event`
 * method with the exact `(payload) => void` signature.
 *
 * The payload is resolved through `TEventPayloadFor`, typed by the Feature's
 * `TChannelDefinition`.
 *
 * No `metas` parameter yet: a second `metas: TMessageMetas` parameter comes
 * with stratum 1b (ADR-04).
 */
export type TChannelCallbacks<TContract extends TFeatureContract> = UnionToIntersection<
  {
    [Namespace in keyof TContract & string]: {
      [EventName in TContract[Namespace]["listens"][number] as TChannelHandlerName<Namespace, EventName & string>]: (
        payload: TEventPayloadFor<TContract, `${Namespace}:${EventName & string}`>
      ) => void;
    };
  }[keyof TContract & string]
>;

// ─── Handler contexts (migration lot M6.1, theory A3, A4, D17) ──────────────

/**
 * Read context: what a Query handler receives (A3.g). Read-only and transitive:
 * it can only query. Any other operation is refused by the kernel.
 */
export type TFeatureQueryContext = {
  /** Causal context of the message being handled, established by the kernel (G8, ADR-04). Read-only. */
  readonly cause: TCausalContext;
  /** Queries a declared Channel; returns the typed result (G5: synchronous, read-only). */
  query<
    TChannel extends TChannelDefinition,
    TNamespace extends string,
    TQueryName extends keyof TChannel["queries"] & string
  >(
    token: TChannelToken<TChannel, TNamespace>,
    name: TQueryName,
    params: TChannel["queries"][TQueryName]["params"]
  ): TChannel["queries"][TQueryName]["result"];
};

/**
 * Context of a handler that processes a deferred message (Command, Event,
 * Entity notification): the unit it runs in can emit on the Feature's own
 * Channel and mutate its own Entity. There is no `trigger`: a Feature never
 * addresses a Command (D17).
 */
export type TFeatureContext<
  TChannel extends TChannelDefinition = TChannelDefinition,
  TEntity extends Entity<TJsonSerializable> = Entity<TJsonSerializable>
> = TFeatureQueryContext & {
  /** Emits an Event on the Feature's own Channel (A3.e); delivered after the unit validates (G5). */
  emit<TEventName extends keyof TChannel["events"] & string>(
    event: TEventName,
    payload: TChannel["events"][TEventName]
  ): void;
  /**
   * Mutates the Entity (A4.a, G7). Returns the notification event, or `null`
   * when the recipe changed nothing. Two overloads, as in ADR-10.
   */
  mutate(
    intent: string,
    recipe: TEntityRecipe<TEntityState<TEntity>>
  ): TEntityEvent<TEntityState<TEntity>> | null;
  mutate(
    intent: string,
    params: TMutationParams,
    recipe: TEntityRecipe<TEntityState<TEntity>>
  ): TEntityEvent<TEntityState<TEntity>> | null;
};

// ─── Feature callbacks (ADR-09 — I88 symmetry extended to Feature) ──

/**
 * Command handlers REQUIRED by a concrete Feature.
 *
 * I48 command convention: `on{Cmd}Command` (`Command` suffix).
 * For each command `CommandName ∈ keyof TChannel["commands"]`, requires the method
 * `on{CommandName}Command(payload: TChannel["commands"][CommandName]): void`.
 *
 * @example
 *   TCommandCallbacks<{ commands: { addItem: { productId: string } }; ... }>
 *   → { onAddItemCommand(payload: { productId: string }): void }
 */
export type TCommandCallbacks<
  TChannel extends TChannelDefinition,
  TEntity extends Entity<TJsonSerializable> = Entity<TJsonSerializable>
> = {
  [CommandName in keyof TChannel["commands"] & string as `on${Capitalize<CommandName>}Command`]: (
    payload: TChannel["commands"][CommandName],
    context: TFeatureContext<TChannel, TEntity>
  ) => void;
};

/**
 * Query handlers REQUIRED by a concrete Feature.
 *
 * I48 request convention: `on{Req}Query` (`Query` suffix).
 * For each request `QueryName ∈ keyof TChannel["queries"]`, requires the method
 * `on{QueryName}Query(params: TChannel["queries"][QueryName]["params"]): TChannel["queries"][QueryName]["result"]`.
 */
export type TQueryCallbacks<TChannel extends TChannelDefinition> = {
  [QueryName in keyof TChannel["queries"] & string as `on${Capitalize<QueryName>}Query`]: (
    params: TChannel["queries"][QueryName]["params"],
    context: TFeatureQueryContext
  ) => TChannel["queries"][QueryName]["result"];
};

/**
 * Listen handlers REQUIRED for each token of `TListens[number]`.
 *
 * I48 channel convention: `on{Namespace}{EventName}Event` — the namespace prefix
 * tells events of distinct Channels apart (no collision).
 *
 * **`UnionToIntersection` is REQUIRED** (see ADR-09).
 * Without it, the distributive conditional yields a union of objects
 * `{ …cart } | { …wishlist }` that TS rejects as an `implements` target
 * (TS2422). `UnionToIntersection` merges them into an intersection usable
 * as an `implements` target.
 */
export type TListenCallbacks<
  TListens extends readonly TChannelToken<TChannelDefinition, string>[],
  TChannel extends TChannelDefinition = TChannelDefinition,
  TEntity extends Entity<TJsonSerializable> = Entity<TJsonSerializable>
> = UnionToIntersection<
  TListens[number] extends infer Token
    ? Token extends TChannelToken<infer Definition, infer Namespace>
      ? {
          [EventName in keyof Definition["events"] &
            string as `on${Capitalize<Namespace & string>}${Capitalize<EventName>}Event`]: (
            payload: Definition["events"][EventName],
            context: TFeatureContext<TChannel, TEntity>
          ) => void;
        }
      : never
    : never
>;

/**
 * Compile-time enforcement type for the handlers of a concrete Feature.
 *
 * Contract/Callbacks symmetry (ADR-09, I88, I92):
 * `implements TFeatureCallbacks<TChannel, TListens>` makes the compiler require
 * the presence and exact signature of ALL derived handlers:
 *   - `onXxxCommand`        for each `CommandName ∈ keyof TChannel["commands"]`
 *   - `onXxxQuery`        for each `QueryName ∈ keyof TChannel["queries"]`
 *   - `on{Namespace}{EventName}Event`    for each `(token, event) ∈ TListens`
 *
 * Missing handler → TS2515; wrong signature → TS2416.
 *
 * @example
 * ```ts
 * class CartFeature
 *   extends Feature<CartEntity, TCartChannel, "cart">
 *   implements TFeatureCallbacks<TCartChannel, typeof cartListens>
 * { … }
 * ```
 */
export type TFeatureCallbacks<
  TChannel extends TChannelDefinition,
  TListens extends readonly TChannelToken<TChannelDefinition, string>[] =
    readonly [],
  TEntity extends Entity<TJsonSerializable> = Entity<TJsonSerializable>
> = TCommandCallbacks<TChannel, TEntity> &
  TQueryCallbacks<TChannel> &
  TListenCallbacks<TListens, TChannel, TEntity>;

// ─── Runtime safety net ─────────────────────────────────────────────────────

/** Runtime camelCase format check. */
export function isCamelCaseNamespace(namespace: string): boolean {
  return CAMEL_CASE_REGEX.test(namespace);
}

/** Runtime reserved-name check. */
export function isReservedNamespace(namespace: string): namespace is ReservedNamespace {
  return (RESERVED_NAMESPACES as readonly string[]).includes(namespace);
}

/**
 * Safety net — checks format + reservation at runtime.
 *
 * Called by the `Feature` constructor (immutable from construction) and by
 * `Application.start()` (whole-manifest validation). Throws
 * `BonsaiNamespaceError` with a stable code.
 */
export function assertValidNamespace(namespace: string, options?: { readonly framework?: boolean }): void {
  if (typeof namespace !== "string" || namespace.length === 0) {
    throw new BonsaiNamespaceError(
      "NAMESPACE_INVALID_FORMAT",
      `Namespace must be a non-empty string, received: ${String(namespace)}`
    );
  }
  if (!isCamelCaseNamespace(namespace)) {
    throw new BonsaiNamespaceError(
      "NAMESPACE_INVALID_FORMAT",
      `Namespace "${namespace}" must be camelCase (lowercase first letter, letters only)`
    );
  }
  if (isReservedNamespace(namespace) && options?.framework !== true) {
    throw new BonsaiNamespaceError(
      "NAMESPACE_RESERVED",
      `Namespace "${namespace}" is reserved by the framework`
    );
  }
}
