import type { TChannelDefinition, TChannelToken } from "@bonsai/kernel";

/** Token of any Channel, whatever its contract and namespace. */
type TAnyChannelToken = TChannelToken<TChannelDefinition, string>;

/**
 * Dependencies declared by a Feature (P2, D16): the only Channels it may
 * interact with besides its own.
 *
 *   - `listens`   : Channels whose Events it listens to (C3 — I2)
 *   - `queries`   : Channels it may query (C5 — I17)
 *   - `dependsOn` : Channels it queries **during its own initial unit** (C.1);
 *                   the kernel starts it after them. Each MUST also be in
 *                   `queries` (checked by `Feature`, see `TValidFeatureDependencies`).
 *
 * Declared once, as a constant co-located with the Feature, then given as the
 * fourth type parameter of `Feature` and returned by `get dependencies()`:
 *
 * ```ts
 * const cartFeatureDependencies = {
 *   listens: [UserFeature.channel],
 *   queries: [CatalogFeature.channel],
 *   dependsOn: [CatalogFeature.channel]
 * } as const satisfies TFeatureDependencies;
 *
 * type TCartFeatureDependencies = typeof cartFeatureDependencies;
 * ```
 *
 * A missing key declares nothing: a Feature without dependencies returns
 * `{}`.
 */
export type TFeatureDependencies = {
  readonly listens?: readonly TAnyChannelToken[];
  readonly queries?: readonly TAnyChannelToken[];
  readonly dependsOn?: readonly TAnyChannelToken[];
};

/** Dependencies of a Feature that declares none (default of `Feature`). */
export type TNoFeatureDependencies = Readonly<Record<never, never>>;

/** Tokens of the Channels listened to, as a tuple (`readonly []` when none). */
export type TListenedTokens<TDependencies> = TDependencies extends {
  readonly listens: infer Listens extends readonly TAnyChannelToken[];
} ? Listens
  : readonly [];

/** Tokens of the queried Channels, as a tuple (`readonly []` when none). */
export type TQueriedTokens<TDependencies> = TDependencies extends {
  readonly queries: infer Queries extends readonly TAnyChannelToken[];
} ? Queries
  : readonly [];

/** Union of the tokens of the queried Channels (`never` when none). */
export type TQueriedToken<TDependencies> = TDependencies extends {
  readonly queries: infer Queries extends readonly TAnyChannelToken[];
} ? Queries[number]
  : never;

/**
 * Constraint of the fourth type parameter of `Feature`: well-formed
 * dependencies whose `dependsOn` only names queried Channels (C.1). A startup
 * dependency missing from `queries` fails to compile where the Feature is
 * declared.
 */
export type TValidFeatureDependencies<TDependencies> = TFeatureDependencies & {
  readonly dependsOn?: readonly TQueriedToken<TDependencies>[];
};
