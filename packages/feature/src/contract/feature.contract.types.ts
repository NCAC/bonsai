import type { TChannelDefinition, TChannelToken } from "@bonsai/kernel";

/**
 * Minimal structural constraint on any Feature a consumer component
 * (View, Composer, Behavior) can reference.
 *
 * In practice `typeof CartFeature` (a constructor with `static readonly channel`)
 * satisfies it. The Channel stays private — only its token is exposed.
 *
 * I80 — no consumer references `TChannelToken` directly.
 */
export type TFeatureReference<
  TChannel extends TChannelDefinition = TChannelDefinition,
  TNamespace extends string = string
> = { readonly channel: TChannelToken<TChannel, TNamespace> };

/**
 * `TFeatureReference` constrained to a given namespace (ADR-14, I87).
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
export type TFeatureReferenceForNamespace<TNamespace extends string> = TFeatureReference<
  TChannelDefinition,
  TNamespace
>;

/**
 * Feature contract module — Feature-grouped (ADR-14).
 *
 * One entry per consumed Feature. The object key MUST match the namespace of
 * the Feature referenced by `feature` (`TFeatureReferenceForNamespace<TNamespace>` — I87).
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
    readonly feature: TFeatureReferenceForNamespace<Namespace>;
    readonly listens: readonly string[];
    readonly triggers: readonly string[];
    readonly queries: readonly string[];
  };
};

/**
 * Minimal contract needed to ask Queries: a Feature reference and its `queries`.
 * A Composer (no `triggers`, D12) satisfies it as much as a View does.
 */
export type TQueryableContract = {
  readonly [Namespace in string]: {
    readonly feature: TFeatureReferenceForNamespace<Namespace>;
    readonly queries: readonly string[];
  };
};
