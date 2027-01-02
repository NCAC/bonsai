/**
 * Type tests — the base of the adapters of the host (ADR-36).
 *
 * Each `@ts-expect-error` locks a rejection. If the typing is loosened, the
 * compiler reports "Unused '@ts-expect-error' directive".
 *
 * Covers:
 *   - a description has one operation per Command and one answer per Query (TS2741);
 *   - its Events are listed exactly (TS2741, TS2353);
 *   - an adapter emits neither `refreshed` nor `failed`: the base does (TS2345);
 *   - an adapter of the domain has no `trigger`, nor `triggers` in its dependencies (TS2339, TS2344);
 *   - `scope` exists only on a category of several instances, `with` only on a single one (TS2339);
 *   - the token of a scoped instance carries its literal namespace.
 *
 * @jest-environment node
 */

import {
  HistoryAdapter,
  type TAdapterChannel,
  type TAdapterDescription,
  type TAdapterReaction,
  type THistoryChannel
} from "@bonsai/host";
import type { TAdapterToken } from "@bonsai/kernel";
import { RouterFeature } from "@bonsai/router";
import { describe, expect, it } from "@jest/globals";
import { PrefixStoreAdapter, type TPrefixStoreChannel } from "../../unit/domain/host/host.fixtures";

type TNone = Readonly<Record<never, never>>;

type TPingChannel = TAdapterChannel<{
  readonly commands: { readonly ping: null };
  readonly events: { readonly ponged: null };
  readonly queries: { readonly count: { readonly params: null; readonly result: number } };
}, null>;

type TPingDescription = TAdapterDescription<"domain", TPingChannel, number, TNone, number>;

const complete: TPingDescription = {
  read: () => 0,
  initial: (reading) => reading,
  refresh: { react: (reading, reaction) => reaction.observe(reading), refreshed: () => null },
  events: { ponged: true },
  operations: { ping: { effect: () => null } },
  queries: { count: (observation) => observation }
};

describe("Description of an adapter (ADR-36)", () => {
  it("a complete description compiles", () => {
    expect(complete.events).toEqual({ ponged: true });
  });

  it("a missing operation, answer or Event does not compile (TS2741)", () => {
    // @ts-expect-error TS2741 — no operation for the Command `ping`
    const noOperation: TPingDescription = { ...complete, operations: {} };
    // @ts-expect-error TS2741 — no answer for the Query `count`
    const noAnswer: TPingDescription = { ...complete, queries: {} };
    // @ts-expect-error TS2741 — the Event `ponged` is not listed
    const noEvent: TPingDescription = { ...complete, events: {} };
    void noOperation;
    void noAnswer;
    void noEvent;
  });

  it("an Event outside the Channel, or of the common trunk, cannot be listed (TS2353)", () => {
    // @ts-expect-error TS2353 — `refreshed` belongs to the common trunk
    const trunk: TPingDescription = { ...complete, events: { ponged: true, refreshed: true } };
    void trunk;
  });
});

describe("Reaction of an adapter (ADR-36)", () => {
  it("an adapter emits its own Events, never the common trunk (TS2345)", () => {
    const react = (reaction: TAdapterReaction<"domain", TPingChannel, number, TNone>): void => {
      reaction.emit("ponged", null);
      // @ts-expect-error TS2345 — `failed` is emitted by the base
      reaction.emit("failed", { operation: "ping", reason: "no" });
    };
    void react;
  });

  it("an adapter of the domain has no trigger (D17 extended, TS2339)", () => {
    const react = (reaction: TAdapterReaction<"domain", TPingChannel, number, TNone>): void => {
      // @ts-expect-error TS2339 — the domain never commands
      reaction.trigger(
        RouterFeature.channel,
        "navigate",
        { location: "/", mode: "push" }
      );
    };
    void react;
  });

  it("an adapter of the interface commands only what its dependencies declare (TS2345)", () => {
    const dependencies = { triggers: [RouterFeature.channel] } as const;
    type TDependencies = typeof dependencies;
    const react = (
      reaction: TAdapterReaction<"interface", TPingChannel, number, TDependencies>
    ): void => {
      reaction.trigger(
        RouterFeature.channel,
        "navigate",
        { location: "/", mode: "push" }
      );
      reaction.trigger(
        // @ts-expect-error TS2345 — the history is not declared in `triggers`
        HistoryAdapter.channel,
        "push",
        { location: "/" }
      );
    };
    void react;
  });

  it("the dependencies of an adapter of the domain have no triggers (TS2344)", () => {
    const dependencies = { triggers: [RouterFeature.channel] } as const;
    type TDependencies = typeof dependencies;
    type TDomainWithTriggers = TAdapterDescription<
      "domain",
      TPingChannel,
      number,
      // @ts-expect-error TS2344 — `triggers` does not exist for the domain
      TDependencies,
      number
    >;
    void (null as unknown as TDomainWithTriggers);
  });
});

describe("Instances of an adapter (ADR-36)", () => {
  it("scope exists only on a category of several instances, with only on a single one (TS2339)", () => {
    // Never run: the methods do not exist, which is what is locked.
    const declare = (): void => {
      // @ts-expect-error TS2339 — the history has a single instance
      HistoryAdapter.scope("history2", {});
      // @ts-expect-error TS2339 — a storage instance is declared by scope
      PrefixStoreAdapter.with({ prefix: "x:" });
    };
    void declare;
  });

  it("the token of a scoped instance carries its literal namespace and its part", () => {
    const cartStore = PrefixStoreAdapter.scope("cartStore", { prefix: "cart:" });
    const token: TAdapterToken<TPrefixStoreChannel, "cartStore", "domain"> = cartStore.channel;
    // @ts-expect-error TS2322 — another namespace
    const other: TAdapterToken<TPrefixStoreChannel, "prefsStore", "domain"> = cartStore.channel;
    const history: TAdapterToken<THistoryChannel, "history", "interface"> = HistoryAdapter.channel;
    void token;
    void other;
    void history;
  });

  it("the parameters of an instance are typed (TS2353)", () => {
    // @ts-expect-error TS2353 — unknown parameter
    PrefixStoreAdapter.scope("cartStore", { prefix: "cart:", unknown: true });
    // @ts-expect-error TS2353 — unknown parameter
    HistoryAdapter.with({ timeout: 10 });
  });
});
