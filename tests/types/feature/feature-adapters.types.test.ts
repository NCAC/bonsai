/**
 * Type tests — the `adapters` key of a Feature's dependencies (ADR-36).
 *
 * Each `@ts-expect-error` locks a rejection. If the typing is loosened, the
 * compiler reports "Unused '@ts-expect-error' directive".
 *
 * Covers:
 *   - only adapters of the domain go under `adapters` (A4.b): neither the history adapter nor a Feature;
 *   - an adapter does not go under `listens` or `queries`; in `dependsOn`, only if queried and of the domain (ADR-37);
 *   - `context.trigger` reaches only the adapters under `adapters.triggers`, with their Commands and payloads (D17);
 *   - `context.query` reaches the adapters under `adapters.queries`.
 *
 * @jest-environment node
 */

import type {
  TFeatureContext,
  TFeatureDependencies,
  TValidFeatureDependencies
} from "@bonsai/feature";
import { HistoryAdapter } from "@bonsai/host";
import { RouterFeature } from "@bonsai/router";
import { describe, expect, it } from "@jest/globals";
import { PrefixStoreAdapter } from "../../unit/domain/host/host.fixtures";

const cartStore = PrefixStoreAdapter.scope("cartStore", { prefix: "cart:" });
const prefsStore = PrefixStoreAdapter.scope("prefsStore", { prefix: "prefs:" });

const valid = {
  queries: [RouterFeature.channel],
  adapters: {
    listens: [cartStore.channel],
    queries: [prefsStore.channel],
    triggers: [cartStore.channel]
  }
} as const satisfies TFeatureDependencies;
type TValid = typeof valid;

const interfaceAdapter = {
  // @ts-expect-error — the history adapter belongs to the user interface (A4.b)
  adapters: { triggers: [HistoryAdapter.channel] }
} as const satisfies TFeatureDependencies;

const featureUnderAdapters = {
  // @ts-expect-error — a Feature is not an adapter
  adapters: { queries: [RouterFeature.channel] }
} as const satisfies TFeatureDependencies;

const adapterUnderListens = {
  // @ts-expect-error — an adapter goes under `adapters`, not under `listens`
  listens: [cartStore.channel]
} as const satisfies TFeatureDependencies;

// ADR-37: a queried adapter of the domain may be a startup dependency, created before the Feature.
const adapterInDependsOn = {
  adapters: { queries: [cartStore.channel] },
  dependsOn: [cartStore.channel]
} as const satisfies TFeatureDependencies;
type TAdapterInDependsOn = typeof adapterInDependsOn;
const startsAfterCartStore: TValidFeatureDependencies<TAdapterInDependsOn> = adapterInDependsOn;

const unqueriedAdapterInDependsOn = {
  adapters: { listens: [cartStore.channel] },
  dependsOn: [cartStore.channel]
} as const satisfies TFeatureDependencies;
type TUnqueriedAdapterInDependsOn = typeof unqueriedAdapterInDependsOn;
// @ts-expect-error — a startup dependency is a Query made at startup: cartStore is only listened to
const waitsWithoutQuerying: TValidFeatureDependencies<TUnqueriedAdapterInDependsOn> =
  unqueriedAdapterInDependsOn;

const interfaceAdapterInDependsOn = {
  // @ts-expect-error — the history adapter belongs to the user interface (A4.b)
  dependsOn: [HistoryAdapter.channel]
} as const satisfies TFeatureDependencies;

type TContext = TFeatureContext<{ commands: {}; events: {}; queries: {} }, never, TValid>;
// Never executed: the calls are only type-checked.
const calls = (context: TContext): void => {
  context.trigger(
    cartStore.channel,
    "set",
    { key: "k", value: "v" }
  );
  context.query(
    prefsStore.channel,
    "get",
    { key: "k" }
  );
  context.query(
    RouterFeature.channel,
    "currentRoute",
    null
  );
  context.trigger(
    // @ts-expect-error — prefsStore is only queried, not commanded
    prefsStore.channel,
    "set",
    { key: "k", value: "v" }
  );
  context.trigger(
    cartStore.channel,
    // @ts-expect-error — no Command `clear` on the adapter
    "clear",
    null
  );
  context.trigger(
    cartStore.channel,
    "set",
    // @ts-expect-error — the payload of `set` has a value
    { key: "k" }
  );
  context.trigger(
    // @ts-expect-error — a Feature commands no Feature (D17)
    RouterFeature.channel,
    "navigate",
    { location: "/", mode: "push" }
  );
  context.query(
    // @ts-expect-error — cartStore is listened to, not queried
    cartStore.channel,
    "get",
    { key: "k" }
  );
};

describe("The adapters of a Feature (ADR-36)", () => {
  it("the declarations and calls above hold at the type level", () => {
    expect(typeof calls).toBe("function");
    expect([
      valid,
      interfaceAdapter,
      featureUnderAdapters,
      adapterUnderListens,
      startsAfterCartStore,
      waitsWithoutQuerying,
      interfaceAdapterInDependsOn
    ])
      .toHaveLength(7);
  });
});
