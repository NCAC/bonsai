import type { TAdapterPart, TChannelDefinition, TChannelToken } from "@bonsai/kernel";

/** Token of any Channel, whatever its contract and namespace. */
type TAnyChannelToken = TChannelToken<TChannelDefinition, string>;

/**
 * Dependencies declared by an adapter (P2, ADR-36), on the model of a
 * Feature's: the only Channels it interacts with besides its own.
 *
 *   - `listens`  : Channels whose Events it listens to, typically to hold a
 *                  resource of the host in projection of the domain (A4.d, B.5);
 *   - `queries`  : Channels it may query;
 *   - `triggers` : Channels it may command — an adapter of the user interface
 *                  only, under the right to command (D18). An adapter of the
 *                  domain never commands (D17 extended): the key does not exist
 *                  for it (`TValidAdapterDependencies`).
 *
 * The Application refuses to start when a dependency names an absent Channel (I70).
 */
export type TAdapterDependencies = {
  readonly listens?: readonly TAnyChannelToken[];
  readonly queries?: readonly TAnyChannelToken[];
  readonly triggers?: readonly TAnyChannelToken[];
};

/** Dependencies of an adapter that declares none. */
export type TNoAdapterDependencies = Readonly<Record<never, never>>;

/** Constraint of the dependencies of an adapter of a given part. */
export type TValidAdapterDependencies<TPart extends TAdapterPart> = TPart extends "interface"
  ? TAdapterDependencies
  : Omit<TAdapterDependencies, "triggers"> & { readonly triggers?: never };

/** Union of the tokens of a key of the dependencies (`never` when none). */
export type TDependencyToken<
  TDependencies,
  TKey extends keyof TAdapterDependencies
> = TDependencies extends { readonly [K in TKey]: infer Tokens extends readonly TAnyChannelToken[] }
  ? Tokens[number]
  : never;
