import type { TAdapterToken, TChannelDefinition, TChannelToken } from "@bonsai/kernel";

/** Token of any Channel, whatever its contract and namespace. */
type TAnyChannelToken = TChannelToken<TChannelDefinition, string>;

/**
 * Token of a Feature's Channel: it carries no part of the host. An adapter's
 * token goes under `adapters`, so that the code says which Channels belong to
 * the host (ADR-36).
 */
type TFeatureToken = TAnyChannelToken & { readonly part?: never };

/**
 * Token of an adapter of the domain (A4.b): a Feature never reaches an
 * adapter of the user interface. `HistoryAdapter.channel` is refused here.
 */
export type TDomainAdapterToken = TAdapterToken<TChannelDefinition, string, "domain">;

/**
 * Adapters of the domain a Feature reaches (ADR-36, D17): it listens to their
 * Events, asks their Queries and addresses them Commands, as a Feature may
 * command an adapter of the domain and no other Feature.
 */
export type TFeatureAdapterDependencies = {
  readonly listens?: readonly TDomainAdapterToken[];
  readonly queries?: readonly TDomainAdapterToken[];
  readonly triggers?: readonly TDomainAdapterToken[];
};

/**
 * Dependencies declared by a Feature (P2, D16): the only Channels it may
 * interact with besides its own.
 *
 *   - `listens`   : Channels whose Events it listens to (C3 — I2)
 *   - `queries`   : Channels it may query (C5 — I17)
 *   - `dependsOn` : Channels it queries **during its own initial unit** (C.1);
 *                   the kernel starts it after them. Each MUST also be in
 *                   `queries` (checked by `Feature`, see `TValidFeatureDependencies`).
 *   - `adapters`  : adapters of the domain it listens to, queries and commands
 *                   (ADR-36). One under `adapters.queries` may be in `dependsOn`:
 *                   it is then created before the Feature (ADR-37).
 *
 * Declared once, as a constant co-located with the Feature, then given as the
 * fourth type parameter of `Feature` and returned by `get dependencies()`:
 *
 * ```ts
 * const cartFeatureDependencies = {
 *   listens: [UserFeature.channel],
 *   queries: [CatalogFeature.channel],
 *   dependsOn: [CatalogFeature.channel],
 *   adapters: { queries: [cartStore.channel], triggers: [cartStore.channel] }
 * } as const satisfies TFeatureDependencies;
 *
 * type TCartFeatureDependencies = typeof cartFeatureDependencies;
 * ```
 *
 * A missing key declares nothing: a Feature without dependencies returns
 * `{}`.
 */
export type TFeatureDependencies = {
  readonly listens?: readonly TFeatureToken[];
  readonly queries?: readonly TFeatureToken[];
  readonly dependsOn?: readonly (TFeatureToken | TDomainAdapterToken)[];
  readonly adapters?: TFeatureAdapterDependencies;
};

/** A tuple of tokens under `TKey`, or `readonly []` when absent. */
type TTokensAt<TDeclaration, TKey extends string> = TDeclaration extends {
  readonly [Key in TKey]: infer Tokens extends readonly TAnyChannelToken[];
} ? Tokens
  : readonly [];

/** The adapter dependencies of a Feature, or none. */
type TAdaptersOf<TDependencies> = TDependencies extends {
  readonly adapters: infer Adapters;
} ? Adapters
  : Readonly<Record<never, never>>;

/** Dependencies of a Feature that declares none (default of `Feature`). */
export type TNoFeatureDependencies = Readonly<Record<never, never>>;

/** Dependencies typed `any` (a manifest of any Feature) give `any` tokens, not a union of guesses. */
type TIfAny<TDependencies, TAny, TOtherwise> = 0 extends 1 & TDependencies ? TAny : TOtherwise;

/** Tokens of the Channels listened to, Features then adapters, as a tuple (`readonly []` when none). */
export type TListenedTokens<TDependencies> = TIfAny<
  TDependencies,
  readonly TAnyChannelToken[],
  readonly [
    ...TTokensAt<TDependencies, "listens">,
    ...TTokensAt<TAdaptersOf<TDependencies>, "listens">
  ]
>;

/** Tokens of the queried Channels, Features then adapters, as a tuple (`readonly []` when none). */
export type TQueriedTokens<TDependencies> = TIfAny<
  TDependencies,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  any,
  readonly [
    ...TTokensAt<TDependencies, "queries">,
    ...TTokensAt<TAdaptersOf<TDependencies>, "queries">
  ]
>;

/** Union of the tokens of the queried Channels (`never` when none). */
export type TQueriedToken<TDependencies> = TQueriedTokens<TDependencies>[number];

/** Tokens of the adapters it commands, as a tuple (`readonly []` when none). */
export type TTriggeredTokens<TDependencies> = TIfAny<
  TDependencies,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  any,
  TTokensAt<TAdaptersOf<TDependencies>, "triggers">
>;

/** Union of the tokens of the adapters it commands (`never` when none). */
export type TTriggeredToken<TDependencies> = TTriggeredTokens<TDependencies>[number];

/**
 * Constraint of the fourth type parameter of `Feature`: well-formed
 * dependencies whose `dependsOn` only names queried Channels, Features or
 * adapters of the domain (C.1, ADR-37). A startup
 * dependency missing from `queries` fails to compile where the Feature is
 * declared.
 */
export type TValidFeatureDependencies<TDependencies> = TFeatureDependencies & {
  readonly dependsOn?: readonly TQueriedToken<TDependencies>[];
};
