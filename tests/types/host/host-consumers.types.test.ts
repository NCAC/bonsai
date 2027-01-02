/**
 * Type tests — `get adapters()` on the consumers (ADR-36).
 *
 * Each `@ts-expect-error` locks a rejection. If the typing is loosened, the
 * compiler reports "Unused '@ts-expect-error' directive".
 *
 * Covers:
 *   - a View triggers and asks only what its `adapters` declare, with the payload of the Channel;
 *   - the key of an entry is the namespace of the adapter (I87, at the use site);
 *   - a Feature is not an adapter: its token has no part;
 *   - a Composer reads an adapter but has no `triggers` (D12).
 *
 * @jest-environment node
 */

import type { TComposeContext, TComposerContract } from "@bonsai/composer";
import type { TAdapterContract } from "@bonsai/feature";
import { HistoryAdapter } from "@bonsai/host";
import { RouterFeature } from "@bonsai/router";
import type { TFactContext, TViewContract } from "@bonsai/view";
import { describe, expect, it } from "@jest/globals";

const adapters = {
  history: {
    adapter: HistoryAdapter,
    listens: ["navigated"] as const,
    triggers: ["back"] as const,
    queries: ["location"] as const
  }
} satisfies TAdapterContract;
type TAdapters = typeof adapters;
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
type TContract = TViewContract<{}, {}, {}, {}, TAdapters>;

// Never executed: the calls are only type-checked.
const viewCalls = (context: TFactContext<TContract>): void => {
  context.trigger("history:back", null);
  context.query("history:location", null).location.toUpperCase();
  // @ts-expect-error — `forward` is not among the declared triggers
  context.trigger("history:forward", null);
  // @ts-expect-error — `push` is not declared either, whatever its payload
  context.trigger("history:push", { location: "/" });
  // @ts-expect-error — the payload of `back` is null
  context.trigger("history:back", { location: "/" });
};

const composerAdapters = {
  history: { adapter: HistoryAdapter, listens: [] as const, queries: ["location"] as const }
};
type TComposerAdapters = typeof composerAdapters;
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
type TSlot = TComposerContract<{}, {}, TComposerAdapters>;
const composerCalls = (context: TComposeContext<TSlot>): void => {
  context.query("history:location", null).sequence.toFixed();
  // @ts-expect-error — a Composer addresses no Command (D12)
  context.trigger("history:back", null);
};

// As for Features, `satisfies` does not compare each key with its namespace:
// the key helpers find no Channel under a wrong key, so its calls are refused.
const misnamed = {
  nav: {
    adapter: HistoryAdapter,
    listens: [] as const,
    triggers: ["back"] as const,
    queries: [] as const
  }
} satisfies TAdapterContract;
type TMisnamedType = typeof misnamed;
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
type TMisnamed = TViewContract<{}, {}, {}, {}, TMisnamedType>;
const misnamedCalls = (context: TFactContext<TMisnamed>): void => {
  // @ts-expect-error — "nav" is not the namespace of HistoryAdapter: no payload
  context.trigger("nav:back", null);
};

describe("Consumers of adapters (ADR-36)", () => {
  it("a View and a Composer reach the adapter through their declarations", () => {
    expect(typeof viewCalls).toBe("function");
    expect(typeof composerCalls).toBe("function");
  });

  it("the key of an entry is the namespace of the adapter (I87), checked where it is used", () => {
    expect(typeof misnamedCalls).toBe("function");
  });

  it("a Feature is not an adapter", () => {
    const feature = {
      // @ts-expect-error — the token of a Feature carries no part of the host
      router: { adapter: RouterFeature, listens: [], triggers: [], queries: [] }
    } satisfies TAdapterContract;
    expect(feature).toBeDefined();
  });
});
