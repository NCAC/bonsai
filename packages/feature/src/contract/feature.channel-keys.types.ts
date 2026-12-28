import type { TChannelDefinition } from "@bonsai/kernel";
import type { CamelCase } from "@bonsai/types";

/**
 * I103 — the keys of the Commands, Events and Queries of a Channel are flat
 * camelCase, letters only, like a namespace (I21): a key is reused in the
 * token `"namespace:key"` and in the name of its handler (`onAddItemCommand`).
 *
 * A Channel satisfies its own image: a valid key keeps its type, any other
 * becomes `never`, which its payload does not satisfy. A `string` key (a
 * generic Channel) passes.
 */
export type TCamelCaseChannel<TChannel extends TChannelDefinition> = {
  readonly [TKind in keyof TChannelDefinition]: {
    readonly [TKey in keyof TChannel[TKind]]: string extends TKey ? TChannel[TKind][TKey]
      : TKey extends CamelCase<TKey & string> ? TChannel[TKind][TKey]
      : never;
  };
};
