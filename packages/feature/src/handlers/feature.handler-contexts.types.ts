import type {
  TAnyEntity,
  TEntityEvent,
  TEntityIntent,
  TEntityRecipe,
  TEntityState,
  TMutationParams
} from "@bonsai/entity";
import type { TCausalContext, TChannelDefinition, TChannelToken } from "@bonsai/kernel";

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
  TEntity extends TAnyEntity = TAnyEntity
> = TFeatureQueryContext & {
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
