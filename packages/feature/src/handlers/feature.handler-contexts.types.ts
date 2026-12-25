import type {
  TAnyEntity,
  TEntityEvent,
  TEntityIntent,
  TEntityRecipe,
  TEntityState,
  TMutationParams
} from "@bonsai/entity";
import type { TCausalContext, TChannelDefinition, TTokenChannel } from "@bonsai/kernel";
import type {
  TFeatureDependencies,
  TNoFeatureDependencies,
  TQueriedToken,
  TQueriedTokens,
  TTriggeredToken,
  TTriggeredTokens
} from "../feature.dependencies.types";

/**
 * Key of the type-only marker of the queried Channels. Never present at
 * runtime: nothing is emitted for it.
 */
declare const QUERIED_CHANNELS: unique symbol;
/** Type-only key of the marker of the commanded adapters. */
declare const TRIGGERED_CHANNELS: unique symbol;

/**
 * Read context: what a Query handler receives (A3.g). Read-only and transitive:
 * it can only query, and only the Channels declared in the `queries` of the
 * Feature's dependencies (P2, I17). Any other operation is refused by the kernel.
 */
export type TFeatureQueryContext<
  TDependencies extends TFeatureDependencies = TNoFeatureDependencies
> = {
  /** Causal context of the message being handled, established by the kernel (G8, ADR-04). Read-only. */
  readonly cause: TCausalContext;
  /**
   * Type-only marker, never present at runtime. Method parameters are
   * bivariant in TypeScript: without it, a handler annotated with a context
   * wider than the declared dependencies would still satisfy
   * `implements TFeatureCallbacks`. A function type in both positions makes two
   * contexts with different queried Channels mutually unassignable. It carries
   * the tuple, not the union: a union empty of tokens is `never`, and a
   * function of `never` would let a context without dependencies pass for any
   * other.
   */
  readonly [QUERIED_CHANNELS]?: (
    tokens: TQueriedTokens<TDependencies>
  ) => TQueriedTokens<TDependencies>;
  /**
   * Queries a Channel declared in `queries`; returns the typed result (G5:
   * synchronous, read-only). Any other token fails to compile.
   */
  query<
    TToken extends TQueriedToken<TDependencies>,
    TQueryName extends keyof TTokenChannel<TToken>["queries"] & string
  >(
    token: TToken,
    name: TQueryName,
    params: TTokenChannel<TToken>["queries"][TQueryName]["params"]
  ): TTokenChannel<TToken>["queries"][TQueryName]["result"];
};

/**
 * Context of a handler that processes a deferred message (Command, Event,
 * Entity notification): the unit it runs in can emit on the Feature's own
 * Channel and mutate its own Entity. There is no `trigger`: a Feature never
 * addresses a Command (D17).
 */
export type TFeatureContext<
  TChannel extends TChannelDefinition = TChannelDefinition,
  TEntity extends TAnyEntity = TAnyEntity,
  TDependencies extends TFeatureDependencies = TNoFeatureDependencies
> = TFeatureQueryContext<TDependencies> & {
  /**
   * Type-only marker, as for the queried Channels: two contexts that command
   * different adapters are mutually unassignable.
   */
  readonly [TRIGGERED_CHANNELS]?: (
    tokens: TTriggeredTokens<TDependencies>
  ) => TTriggeredTokens<TDependencies>;
  /**
   * Addresses a Command to an adapter of the domain declared in
   * `adapters.triggers` (ADR-36, D17); delivered after the unit validates
   * (G5). A Feature commands no other Feature: any other token fails to compile.
   */
  trigger<
    TToken extends TTriggeredToken<TDependencies>,
    TCommandName extends keyof TTokenChannel<TToken>["commands"] & string
  >(
    token: TToken,
    command: TCommandName,
    payload: TTokenChannel<TToken>["commands"][TCommandName]
  ): void;
  /** Emits an Event on the Feature's own Channel (A3.e); delivered after the unit validates (G5). */
  emit<TEventName extends keyof TChannel["events"] & string>(
    event: TEventName,
    payload: TChannel["events"][TEventName]
  ): void;
  /**
   * Mutates the Entity (A4.a, G7). Returns the notification event, or `null`
   * when the recipe changed nothing. Two overloads, as in ADR-10. The intent
   * belongs to the closed list of the Entity (ADR-12, I104).
   */
  mutate(
    intent: TEntityIntent<TEntity>,
    recipe: TEntityRecipe<TEntityState<TEntity>>
  ): TEntityEvent<TEntityState<TEntity>> | null;
  mutate(
    intent: TEntityIntent<TEntity>,
    params: TMutationParams,
    recipe: TEntityRecipe<TEntityState<TEntity>>
  ): TEntityEvent<TEntityState<TEntity>> | null;
};
