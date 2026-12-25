/**
 * Contracts of a Channel (ADR-14) — types only.
 *
 * The tri-lane `Channel` class and the `Radio` singleton that carried messages
 * before the communication kernel (lot M6) are removed (lot M6.3b): messages
 * travel through `Root`, which owns the Channel of each component. What stays
 * here is the *declaration* of a Channel: its lanes and the token a Feature
 * carries as `static readonly channel`.
 *
 * @see docs/theorie.md — A3.b, A3.e, D16
 * @see ADR-14 — typed contracts: TChannelDefinition, TChannelToken
 */

// ── Structural contract of a Channel (ADR-14) ──────────────────────────────

/**
 * Declares the full contract of a Channel: every lane and its types.
 * Each Feature declares its own `TChannelDefinition` in its `.feature.ts`
 * file (single, co-located source of truth — I74).
 */
export type TChannelDefinition = {
  readonly commands: Record<string, unknown>;
  readonly events: Record<string, unknown>;
  readonly queries: Record<string, { params: unknown; result: unknown }>;
};

/**
 * Phantom token carried as `static readonly channel` on every Feature.
 *
 * Encodes both the namespace (runtime) and the Channel definition
 * (compile time). Lets any consumer (View, external Feature) name a typed
 * Channel without holding a reference to a Feature instance (ADR-14).
 *
 * `_definition` is an optional phantom field — never assigned at runtime, present
 * only so TypeScript structurally distinguishes two tokens carrying
 * different `TChannel` on the same namespace.
 */
export type TChannelToken<
  TChannel extends TChannelDefinition,
  TNamespace extends string = string
> = {
  readonly namespace: TNamespace;
  /**
   * Events the Channel's owner may emit (D16: everything a component can do
   * is declared at its creation). Required of a Feature's own token by the
   * kernel.
   */
  readonly events?: readonly string[];
  readonly _definition?: TChannel;
};

/** Extracts the channel definition carried by a `TChannelToken`. */
export type TTokenChannel<TToken> = TToken extends TChannelToken<infer Channel, any> ? Channel
  : never;

// ── Adapters of the host (ADR-36) ───────────────────────────────────────────

/** Part of the model an adapter of the host belongs to (11.1, annex B.3). */
export type TAdapterPart = "interface" | "domain";

/**
 * Token of the Channel of an adapter of the host (ADR-36): a `TChannelToken`
 * that also carries the adapter's part, so that the types can check A4.b — a
 * Feature only depends on adapters of the domain. Declared here, not in
 * `@bonsai/host`, so that `@bonsai/feature` can name it without depending on
 * the adapters.
 */
export type TAdapterToken<
  TChannel extends TChannelDefinition,
  TNamespace extends string = string,
  TPart extends TAdapterPart = TAdapterPart
> = TChannelToken<TChannel, TNamespace> & {
  readonly part: TPart;
};
