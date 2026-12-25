import type { TAdapterToken, TChannelDefinition } from "@bonsai/kernel";

/**
 * Adapters consumed by a View, a Behavior or a Composer (ADR-36).
 *
 * Declared by `get adapters()`, beside `get features()`: the distinction is
 * visible in the code, while both reach a Channel the same way (A3). One entry
 * per adapter, keyed by its namespace; `adapter` is the class of single
 * instance (`HistoryAdapter`) or the declared instance (`cartStorage`), both
 * carrying the typed token of the Channel.
 *
 * ```ts
 * get adapters() {
 *   return {
 *     history: { adapter: HistoryAdapter, listens: ["navigated"], triggers: ["back"], queries: [] }
 *   } satisfies TAdapterContract;
 * }
 * ```
 *
 * Declared here, not in `@bonsai/host`, so that the consumers' contracts name
 * it without depending on the adapters.
 */
export type TAdapterContract = {
  readonly [Namespace in string]: {
    readonly adapter: { readonly channel: TAdapterToken<TChannelDefinition, Namespace> };
    readonly listens: readonly string[];
    readonly triggers: readonly string[];
    readonly queries: readonly string[];
  };
};

/** Adapters consumed by a Composer: no `triggers` (D12). */
export type TQueryableAdapterContract = {
  readonly [Namespace in string]: {
    readonly adapter: { readonly channel: TAdapterToken<TChannelDefinition, Namespace> };
    readonly listens: readonly string[];
    readonly queries: readonly string[];
  };
};

/**
 * The entries of an adapter contract in the shape of a Feature contract, so
 * that the key helpers (`TFlatQueries`, `TCommandPayloadFor`…) read both the
 * same way: they only need the typed token of the Channel.
 */
export type TAdapterEntries<TAdapters> = {
  readonly [Namespace in keyof TAdapters]: Omit<TAdapters[Namespace], "adapter"> & {
    readonly feature: TAdapters[Namespace] extends { readonly adapter: infer Reference } ? Reference
      : never;
  };
};

/**
 * Every Channel a contract reaches: its Features and its adapters. Used in
 * place of `TContract["features"]` wherever a key `"namespace:name"` is typed.
 */
export type TContractChannels<
  TContract extends { readonly features: unknown; readonly adapters: unknown }
> = TContract["features"] & TAdapterEntries<TContract["adapters"]>;
