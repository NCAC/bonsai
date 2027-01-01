/**
 * Type tests — the synchronous catalogue (ADR-38).
 *
 * Each `@ts-expect-error` locks a rejection. If the typing is loosened, the
 * compiler reports "Unused '@ts-expect-error' directive".
 *
 * Covers:
 *   - a View scrolls through `get adapters()`, with typed positions;
 *   - a projection of the scrolling uses its own operations, and addresses no Command (D18);
 *   - the viewport is an adapter of the domain: a Feature may query it, not the scrolling (A4.b).
 *
 * @jest-environment node
 */

import type { TAdapterContract, TFeatureContext, TFeatureDependencies } from "@bonsai/feature";
import { ScrollAdapter, scrollProjections, ViewportAdapter } from "@bonsai/host";
import { RouterFeature } from "@bonsai/router";
import type { TFactContext, TViewContract } from "@bonsai/view";
import { describe, expect, it } from "@jest/globals";

const adapters = {
  scroll: {
    adapter: ScrollAdapter,
    listens: [] as const,
    triggers: ["to"] as const,
    queries: ["position"] as const
  }
} satisfies TAdapterContract;
type TAdapters = typeof adapters;
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
type TContract = TViewContract<{}, {}, {}, {}, TAdapters>;

// Never executed: the calls are only type-checked.
const viewCalls = (context: TFactContext<TContract>): void => {
  context.trigger("scroll:to", { y: 0, behavior: "smooth" });
  context.query("scroll:position", null).y.toFixed();
  // @ts-expect-error — the behavior of a scrolling is "auto" or "smooth"
  context.trigger("scroll:to", { y: 0, behavior: "instant" });
};

const projections = scrollProjections({
  dependencies: { listens: [RouterFeature.channel] },
  on: {
    router: {
      routeChanged: (_route, scroll) => {
        scroll.toTop();
        // @ts-expect-error — a projection addresses no Command: an Event grants no right to command (D18)
        scroll.trigger(
          RouterFeature.channel,
          "navigate",
          { location: "/", mode: "push" }
        );
      }
    }
  }
});

const viewportDependencies = {
  adapters: { queries: [ViewportAdapter.channel] }
} as const satisfies TFeatureDependencies;
type TFeature = TFeatureContext<
  { commands: {}; events: {}; queries: {} },
  never,
  typeof viewportDependencies
>;
const featureCalls = (context: TFeature): void => {
  context.query(
    ViewportAdapter.channel,
    "breakpoint",
    null
  );
};

const featureScrolling = {
  // @ts-expect-error — the scrolling belongs to the user interface (A4.b)
  adapters: { triggers: [ScrollAdapter.channel] }
} as const satisfies TFeatureDependencies;

describe("Synchronous catalogue (ADR-38)", () => {
  it("the declarations and calls above hold at the type level", () => {
    expect([viewCalls, projections, featureCalls, featureScrolling]).toHaveLength(4);
  });
});
