import type { TChannelToken } from "@bonsai/kernel";
import type { TFeatureContract, TQueryableContract } from "./feature.contract.types";

/**
 * Payload of an event from a `"ns:event"` key and the Feature contract.
 *
 * Resolution:
 *   1. Splits `TKey` into `${Namespace}:${EventName}` with a template literal.
 *   2. Extracts the Channel definition `Definition` through the static token.
 *   3. Reads `Definition["events"][EventName]`.
 */
export type TEventPayloadFor<
  TContract extends TFeatureContract,
  TKey extends string
> = TKey extends `${infer Namespace}:${infer EventName}`
  ? Namespace extends keyof TContract
    ? TContract[Namespace]["feature"]["channel"] extends TChannelToken<infer Definition, Namespace>
      ? EventName extends keyof Definition["events"]
        ? Definition["events"][EventName]
        : never
      : never
    : never
  : never;

/** Payload of a command from a `"ns:cmd"` key. */
export type TCommandPayloadFor<
  TContract extends TFeatureContract,
  TKey extends string
> = TKey extends `${infer Namespace}:${infer CommandName}`
  ? Namespace extends keyof TContract
    ? TContract[Namespace]["feature"]["channel"] extends TChannelToken<infer Definition, Namespace>
      ? CommandName extends keyof Definition["commands"]
        ? Definition["commands"][CommandName]
        : never
      : never
    : never
  : never;

/** Params of a request from a `"ns:req"` key. */
export type TQueryParamsFor<
  TContract extends TQueryableContract,
  TKey extends string
> = TKey extends `${infer Namespace}:${infer QueryName}`
  ? Namespace extends keyof TContract
    ? TContract[Namespace]["feature"]["channel"] extends TChannelToken<infer Definition, Namespace>
      ? QueryName extends keyof Definition["queries"]
        ? Definition["queries"][QueryName]["params"]
        : never
      : never
    : never
  : never;

/** Result of a request from a `"ns:req"` key. */
export type TQueryResultFor<
  TContract extends TQueryableContract,
  TKey extends string
> = TKey extends `${infer Namespace}:${infer QueryName}`
  ? Namespace extends keyof TContract
    ? TContract[Namespace]["feature"]["channel"] extends TChannelToken<infer Definition, Namespace>
      ? QueryName extends keyof Definition["queries"]
        ? Definition["queries"][QueryName]["result"]
        : never
      : never
    : never
  : never;
