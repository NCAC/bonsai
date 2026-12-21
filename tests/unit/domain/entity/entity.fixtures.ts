/** Fixtures shared by the tests of tests/unit/domain/entity/. */
import { Entity, type TEntityEvent } from "@bonsai/entity";
import { Feature, type TFeatureContext, type TFeatureQueryContext } from "@bonsai/feature";
import type { TCausalContext, TChannelToken } from "@bonsai/kernel";

// ─── Fixtures ──────────────────────────────────────────────────────────────

export type TState = { count: number; label: string; tags: string[] };

/** Closed list of the intents of the test Entity (ADR-12, I104). */
export type TCounterIntent =
  | "counter:addTag"
  | "counter:breakCount"
  | "counter:changeCount"
  | "counter:explodeRecipe"
  | "counter:incrementCount"
  | "counter:incrementWithPayload"
  | "counter:reenterCount"
  | "counter:repairCount"
  | "counter:rewriteCount"
  | "counter:setLabel"
  | "counter:setLabelAndCount";

export class CounterEntity extends Entity<TState, TCounterIntent> {
  protected defineInitialState(): TState {
    return { count: 0, label: "start", tags: [] };
  }
  override get invariants() {
    return [
      { name: "count-never-negative", check: (state: TState) => state.count >= 0 },
      { name: "label-not-empty", check: (state: TState) => state.label !== "" }
    ];
  }
}

export type TChannel = {
  commands: {
    increment: { by: number };
    setLabel: { label: string };
    noop: null;
    noopWithPayload: null;
    tagTwice: null;
    explode: null;
    breakAndRepair: null;
    breakCount: null;
    withPayload: { payload: unknown };
    loop: null;
    setBoth: null;
    emitThenFail: null;
  };
  events: { countChanged: { count: number } };
  queries: {
    state: { params: null; result: TState };
    notifications: { params: null; result: string[] };
  };
};

/** Observations made by handlers, outside the Feature (no mutable field in a component, A0.c). */
export const log: string[] = [];
export const events: TEntityEvent<TState>[] = [];
export const causes: TCausalContext[] = [];
export const behaviour: { handler: "ok" | "throw" | "loop" } = { handler: "ok" };

export type TContext = TFeatureContext<TChannel, CounterEntity>;

export class CounterFeature extends Feature<CounterEntity, TChannel, "counter"> {
  static readonly channel: TChannelToken<TChannel, "counter"> = {
    namespace: "counter",
    events: ["countChanged"]
  };
  get listens() {
    return [] as const;
  }
  get queries() {
    return [] as const;
  }
  protected get Entity() {
    return CounterEntity;
  }

  onIncrementCommand(payload: { by: number }, context: TContext): void {
    const event = context.mutate("counter:incrementCount", (draft) => {
      draft.count += payload.by;
    });
    if (event !== null) events.push(event);
  }
  onSetLabelCommand(payload: { label: string }, context: TContext): void {
    events.push(
      context.mutate("counter:setLabel", (draft) => {
        draft.label = payload.label;
      })!
    );
  }
  onNoopCommand(_params: null, context: TContext): void {
    log.push(`noop returned ${
      String(context.mutate("counter:rewriteCount", (draft) => {
        draft.label = draft.label;
      }))
    }`);
  }
  onNoopWithPayloadCommand(_params: null, context: TContext): void {
    context.mutate(
      "counter:rewriteCount",
      { payload: 1 },
      () => undefined
    );
  }
  onTagTwiceCommand(_params: null, context: TContext): void {
    context.mutate("counter:addTag", (draft) => {
      draft.tags.push("a");
    });
    context.mutate("counter:addTag", (draft) => {
      draft.tags.push("b");
    });
  }
  onExplodeCommand(_params: null, context: TContext): void {
    context.mutate("counter:explodeRecipe", (draft) => {
      draft.count = 99;
      throw new Error("recipe failed");
    });
  }
  onBreakAndRepairCommand(_params: null, context: TContext): void {
    // Intermediate violation, repaired before the end of the unit (A4.a).
    context.mutate("counter:breakCount", (draft) => {
      draft.count = -5;
    });
    context.mutate("counter:repairCount", (draft) => {
      draft.count = 5;
    });
  }
  onBreakCountCommand(_params: null, context: TContext): void {
    context.mutate("counter:breakCount", (draft) => {
      draft.count = -1;
    });
  }
  onWithPayloadCommand(payloadValue: { payload: unknown }, context: TContext): void {
    causes.push(context.cause);
    events.push(
      context.mutate(
        "counter:incrementWithPayload",
        { payload: payloadValue.payload },
        (draft) => {
          draft.count += 1;
        }
      )!
    );
  }
  onSetBothCommand(_params: null, context: TContext): void {
    // label is written before count: changedKeys follow the patches, handlers follow the alphabet.
    context.mutate("counter:setLabelAndCount", (draft) => {
      draft.label = "both";
      draft.count = 9;
    });
  }
  onLoopCommand(_params: null, context: TContext): void {
    behaviour.handler = "loop";
    context.mutate("counter:reenterCount", (draft) => {
      draft.count += 1;
    });
  }
  onEmitThenFailCommand(_params: null, context: TContext): void {
    context.mutate("counter:changeCount", (draft) => {
      draft.count = 7;
    });
    context.emit("countChanged", { count: 7 });
    throw new Error("late failure");
  }

  // I96 — notifications
  onCountEntityUpdated(
    previous: number,
    next: number,
    patches: unknown[],
    _context: TContext
  ): void {
    log.push(`count ${previous}->${next} patches=${patches.length}`);
    if (behaviour.handler === "throw") throw new Error("handler failed");
  }
  onLabelEntityUpdated(previous: string, next: string): void {
    log.push(`label ${previous}->${next}`);
  }
  onTagsEntityUpdated(previous: string[], next: string[]): void {
    log.push(`tags ${previous.length}->${next.length}`);
  }
  onAnyEntityUpdated(event: TEntityEvent<TState>, context: TContext): void {
    log.push(`any ${event.intent} [${event.changedKeys.join(",")}]`);
    if (behaviour.handler === "loop") {
      context.mutate("counter:reenterCount", (draft) => {
        draft.count += 1;
      });
    }
  }

  onStateQuery(_params: null, _context: TFeatureQueryContext): TState {
    return this.entity.state;
  }
  onNotificationsQuery(): string[] {
    return [...log];
  }
}

export const features = { counter: CounterFeature };
