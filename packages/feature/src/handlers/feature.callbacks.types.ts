import type { TAnyEntity } from "@bonsai/entity";
import type { TChannelDefinition, TChannelToken } from "@bonsai/kernel";
import type { UnionToIntersection } from "@bonsai/types";
import type {
  TFeatureDependencies,
  TListenedTokens,
  TNoFeatureDependencies
} from "../feature.dependencies.types";
import type { TFeatureContext, TFeatureQueryContext } from "./feature.handler-contexts.types";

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
  TEntity extends TAnyEntity = TAnyEntity,
  TDependencies extends TFeatureDependencies = TNoFeatureDependencies
> = {
  [CommandName in keyof TChannel["commands"] & string as `on${Capitalize<CommandName>}Command`]: (
    payload: TChannel["commands"][CommandName],
    context: TFeatureContext<TChannel, TEntity, TDependencies>
  ) => void;
};

/**
 * Query handlers REQUIRED by a concrete Feature.
 *
 * I48 request convention: `on{Req}Query` (`Query` suffix).
 * For each request `QueryName ∈ keyof TChannel["queries"]`, requires the method
 * `on{QueryName}Query(params: TChannel["queries"][QueryName]["params"]): TChannel["queries"][QueryName]["result"]`.
 */
export type TQueryCallbacks<
  TChannel extends TChannelDefinition,
  TDependencies extends TFeatureDependencies = TNoFeatureDependencies
> = {
  [QueryName in keyof TChannel["queries"] & string as `on${Capitalize<QueryName>}Query`]: (
    params: TChannel["queries"][QueryName]["params"],
    context: TFeatureQueryContext<TDependencies>
  ) => TChannel["queries"][QueryName]["result"];
};

/**
 * Listen handlers REQUIRED for each token of the `listens` of the dependencies.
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
  TChannel extends TChannelDefinition,
  TEntity extends TAnyEntity = TAnyEntity,
  TDependencies extends TFeatureDependencies = TNoFeatureDependencies
> = UnionToIntersection<
  TListenedTokens<TDependencies>[number] extends infer Token
    ? Token extends TChannelToken<infer Definition, infer Namespace> ? {
        [
          EventName in
            & keyof Definition["events"]
            & string as `on${Capitalize<Namespace & string>}${Capitalize<EventName>}Event`
        ]: (
          payload: Definition["events"][EventName],
          context: TFeatureContext<TChannel, TEntity, TDependencies>
        ) => void;
      }
    : never
    : never
>;

/**
 * Compile-time enforcement type for the handlers of a concrete Feature.
 *
 * Contract/Callbacks symmetry (ADR-09, I88, I92):
 * `implements TFeatureCallbacks<TChannel, TEntity, TDependencies>` makes the
 * compiler require the presence and exact signature of ALL derived handlers:
 *   - `onXxxCommand`                  for each `CommandName ∈ keyof TChannel["commands"]`
 *   - `onXxxQuery`                    for each `QueryName ∈ keyof TChannel["queries"]`
 *   - `on{Namespace}{EventName}Event` for each `(token, event)` of `TDependencies["listens"]`
 *
 * Every handler receives a context typed by the same dependencies: its
 * `query` accepts only the tokens of `TDependencies["queries"]`, and a handler
 * annotated with other dependencies is refused (P2, I17).
 *
 * Missing handler → TS2515; wrong signature or context → TS2416.
 *
 * @example
 * ```ts
 * class CartFeature
 *   extends Feature<CartEntity, TCartChannel, "cart", TCartFeatureDependencies>
 *   implements TFeatureCallbacks<TCartChannel, CartEntity, TCartFeatureDependencies>
 * { … }
 * ```
 */
export type TFeatureCallbacks<
  TChannel extends TChannelDefinition,
  TEntity extends TAnyEntity = TAnyEntity,
  TDependencies extends TFeatureDependencies = TNoFeatureDependencies
> =
  & TCommandCallbacks<TChannel, TEntity, TDependencies>
  & TQueryCallbacks<TChannel, TDependencies>
  & TListenCallbacks<TChannel, TEntity, TDependencies>;
