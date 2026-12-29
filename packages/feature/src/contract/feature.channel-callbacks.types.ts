import type { UnionToIntersection } from "@bonsai/types";
import type { TEventPayloadFor } from "./feature.contract-payloads.types";
import type { TFeatureContract } from "./feature.contract.types";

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
      [
        EventName in TContract[Namespace]["listens"][number] as TChannelHandlerName<
          Namespace,
          EventName & string
        >
      ]: (
        payload: TEventPayloadFor<TContract, `${Namespace}:${EventName & string}`>
      ) => void;
    };
  }[keyof TContract & string]
>;
